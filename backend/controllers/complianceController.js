const ComplianceCalculation = require('../models/ComplianceCalculation');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');

// Tax slabs for India 2024 (FY 2023-24)
const TAX_SLABS = [
  { min: 0, max: 250000, rate: 0 },
  { min: 250001, max: 500000, rate: 0.05 },
  { min: 500001, max: 1000000, rate: 0.20 },
  { min: 1000001, max: Infinity, rate: 0.30 }
];

// Professional tax by state (annual)
const PT_SLABS = {
  AP: { min: 0, max: 10000, rate: 0 },
  TG: { min: 0, max: 10000, rate: 0 },
  MH: { min: 0, max: 100000, rate: 100 },
  KA: { min: 0, max: 100000, rate: 0 },
  default: { min: 0, max: 100000, rate: 0 }
};

// @desc    Calculate compliance for payroll
// @route   POST /api/compliance/calculate
exports.calculateCompliance = async (req, res) => {
  try {
    const { payrollId, month, year } = req.body;
    const payroll = await Payroll.findById(payrollId).populate('employee');

    if (!payroll) return res.status(400).json({ message: 'Payroll not found' });
    if (!payroll.employee) return res.status(400).json({ message: 'Employee not found' });

    const employee = payroll.employee;
    const financialYear = getFinancialYear(month, year);

    // PF Calculation: 12% of basic salary (employee contribution)
    const pfEmployee = (payroll.basicSalary * 0.12);
    const pfEmployer = (payroll.basicSalary * 0.12);
    const pfPension = (pfEmployee * 0.0833); // 8.33% of employee contribution

    // ESI Calculation: 0.75% by employee, 3.25% by employer (if salary < 21000)
    const esiApplicable = payroll.basicSalary + payroll.hra < 21000;
    const esiEmployee = esiApplicable ? (payroll.basicSalary * 0.0075) : 0;
    const esiEmployer = esiApplicable ? (payroll.basicSalary * 0.0325) : 0;

    // Professional Tax
    const ptState = employee.address?.state || 'default';
    const ptSlab = PT_SLABS[ptState] || PT_SLABS.default;
    const professionalTax = (payroll.basicSalary > ptSlab.min && payroll.basicSalary <= ptSlab.max) ? ptSlab.rate : 0;

    // TDS Calculation (Annual basis)
    const ctc = employee.ctc || payroll.basicSalary * 12;
    const standardDeduction = 250000;
    const taxableIncome = Math.max(0, (ctc * (month / 12)) - standardDeduction);

    // Apply tax slabs
    let taxableAmount = 0;
    const incomeSlabs = [];
    
    for (const slab of TAX_SLABS) {
      if (taxableIncome > slab.min) {
        const upperLimit = Math.min(taxableIncome, slab.max);
        const slabAmount = Math.max(0, upperLimit - slab.min);
        const slabTax = slabAmount * slab.rate;
        taxableAmount += slabTax;
        
        if (slabAmount > 0) {
          incomeSlabs.push({
            slabRange: `${slab.min} - ${slab.max}`,
            rate: slab.rate * 100,
            tax: slabTax
          });
        }
      }
    }

    // Surcharge (15% on income tax if income > 10,000,000 annually)
    const surcharge = ctc > 10000000 ? taxableAmount * 0.15 : 0;
    const cess = (taxableAmount + surcharge) * 0.04;
    const monthlyTDS = (taxableAmount + surcharge + cess) / 12;

    const compliance = await ComplianceCalculation.create({
      payroll: payrollId,
      employee: payroll.employee._id,
      month,
      year,
      pfCalculation: {
        applicableSalary: payroll.basicSalary,
        employeeContribution: pfEmployee,
        employerContribution: pfEmployer,
        pensionContribution: pfPension,
        totalPFAmount: pfEmployee + pfEmployer
      },
      esiCalculation: {
        applicableSalary: payroll.basicSalary,
        employeeContribution: esiEmployee,
        employerContribution: esiEmployer,
        totalESIAmount: esiEmployee + esiEmployer
      },
      ptCalculation: {
        state: ptState,
        applicableSalary: payroll.basicSalary,
        amount: professionalTax
      },
      tdsCalculation: {
        financialYear,
        ctc,
        basicDeduction: standardDeduction,
        taxableIncome,
        taxableAmount,
        monthlyTDS
      },
      incomeSlabs,
      surcharge,
      healthAndEducationCess: cess,
      totalDeductible: pfEmployee + esiEmployee + professionalTax + monthlyTDS
    });

    // Update payroll with compliance values
    payroll.pf = pfEmployee;
    payroll.esi = esiEmployee;
    payroll.professionalTax = professionalTax;
    payroll.tds = monthlyTDS;
    await payroll.save();

    await compliance.populate('employee');
    res.status(201).json(compliance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get compliance calculations
// @route   GET /api/compliance
exports.getCompliance = async (req, res) => {
  try {
    const { employeeId, month, year, page = 1, limit = 10 } = req.query;
    let query = {};
    if (employeeId) query.employee = employeeId;
    if (month) query.month = month;
    if (year) query.year = year;

    const compliances = await ComplianceCalculation.find(query)
      .populate('employee', 'firstName lastName employeeCode')
      .populate('payroll', 'month year status')
      .limit(limit * 1).skip((page - 1) * limit)
      .sort({ year: -1, month: -1 });

    const count = await ComplianceCalculation.countDocuments(query);
    res.json({ 
      compliances, 
      totalPages: Math.ceil(count / limit), 
      currentPage: page, 
      total: count 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single compliance
// @route   GET /api/compliance/:id
exports.getComplianceById = async (req, res) => {
  try {
    const compliance = await ComplianceCalculation.findById(req.params.id)
      .populate('employee')
      .populate('payroll');
    
    if (!compliance) return res.status(404).json({ message: 'Compliance calculation not found' });
    res.json(compliance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper function to get financial year
function getFinancialYear(month, year) {
  if (month <= 3) {
    return `${year - 1}-${year}`;
  } else {
    return `${year}-${year + 1}`;
  }
}

// @desc    Audit compliance calculations
// @route   GET /api/compliance/audit
exports.auditCompliance = async (req, res) => {
  try {
    const { year, month } = req.query;
    const compliances = await ComplianceCalculation.find({ year, month })
      .populate('employee', 'firstName lastName employeeCode')
      .populate('payroll', 'netSalary status');

    const totalPF = compliances.reduce((sum, c) => sum + c.pfCalculation.totalPFAmount, 0);
    const totalESI = compliances.reduce((sum, c) => sum + c.esiCalculation.totalESIAmount, 0);
    const totalTDS = compliances.reduce((sum, c) => sum + c.tdsCalculation.monthlyTDS, 0);
    const totalPT = compliances.reduce((sum, c) => sum + c.ptCalculation.amount, 0);

    res.json({
      totalRecords: compliances.length,
      totalPF,
      totalESI,
      totalTDS,
      totalPT,
      compliances
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
