const ComplianceCalculation = require('../models/ComplianceCalculation');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const TaxSlabConfig = require('../models/TaxSlabConfig');
const { manualAuditLog } = require('../middleware/auditLogging');

/**
 * Calculate tax compliances for India (PF, ESI, PT, TDS)
 * Follows Indian statutory requirements as of FY 2024-25
 */

exports.calculateCompliance = async (req, res) => {
  try {
    const { employeeIds, month, year, tenantId } = req.body;

    // Determine financial year (April-March)
    const isCalendarYearEnd = month <= 3; // Jan-Mar
    const financialYear = isCalendarYearEnd ? `${year - 1}-${year}` : `${year}-${year + 1}`;

    // Get tax slab configuration
    const taxConfig = await TaxSlabConfig.findOne({
      tenantId: tenantId || req.user.tenantId,
      financialYear,
      isActive: true,
    });

    if (!taxConfig) {
      return res.status(400).json({
        message: `Tax configuration not found for FY ${financialYear}`,
      });
    }

    const employees = await Employee.find({
      _id: { $in: employeeIds },
      tenantId: tenantId || req.user.tenantId,
    });

    const complianceRecords = [];

    for (const employee of employees) {
      // Get payroll records from April of FY to current month
      let payrollRecords = [];
      if (isCalendarYearEnd) {
        // April-March (same year to next year)
        payrollRecords = await Payroll.find({
          employee: employee._id,
          $or: [
            { month: { $gte: 3 }, year: year - 1 }, // April-Dec of prev calendar year
            { month: { $lt: 3 }, year: year }, // Jan-Mar of current calendar year
          ],
        });
      } else {
        payrollRecords = await Payroll.find({
          employee: employee._id,
          month: { $lte: month },
          year: year,
        });
      }

      // Calculate cumulative earnings for the financial year
      const totalEarnings = payrollRecords.reduce(
        (sum, p) => sum + (p.grossEarnings || 0),
        0
      );

      // Get payroll for current month
      const currentPayroll = await Payroll.findOne({
        employee: employee._id,
        month,
        year,
      });

      if (!currentPayroll) {
        continue; // Skip if no payroll for this month
      }

      const monthlyEarnings = currentPayroll.grossEarnings || 0;

      // Calculate PF
      const pfCalculation = calculatePF(monthlyEarnings, totalEarnings, taxConfig);

      // Calculate ESI
      const esiCalculation = calculateESI(monthlyEarnings, taxConfig);

      // Calculate Professional Tax
      const ptCalculation = calculateProfessionalTax(
        monthlyEarnings,
        employee.state || 'Default',
        taxConfig
      );

      // Calculate TDS
      const tdsCalculation = calculateTDS(
        totalEarnings,
        employee.pan,
        employee.lifeInsurancePremium,
        taxConfig
      );

      const compliance = new ComplianceCalculation({
        tenantId: tenantId || req.user.tenantId,
        employee: employee._id,
        month,
        year,
        financialYear,
        monthlyEarnings,
        cumulativeEarnings: totalEarnings,

        // PF Details
        pfContribution: pfCalculation.employeeContribution,
        pfEmployerContribution: pfCalculation.employerContribution,
        pfPensionFund: pfCalculation.pensionFund,
        pfAdminCharge: pfCalculation.adminCharge,
        pfInsuranceCharge: pfCalculation.insuranceCharge,
        pfExemption: pfCalculation.exemption,

        // ESI Details
        esiContribution: esiCalculation.employeeContribution,
        esiEmployerContribution: esiCalculation.employerContribution,
        esiEligible: esiCalculation.eligible,

        // PT Details
        ptAmount: ptCalculation.amount,
        ptState: ptCalculation.state,
        ptSlab: ptCalculation.slab,

        // TDS Details
        tdsCumulativeTaxable: tdsCalculation.cumulativeTaxable,
        tdsStandardDeduction: tdsCalculation.standardDeduction,
        tdsIncome: tdsCalculation.income,
        tdsSlabApplied: tdsCalculation.slabApplied,
        tdsTaxAmount: tdsCalculation.taxAmount,
        tdsSurcharge: tdsCalculation.surcharge,
        tdsCess: tdsCalculation.cess,
        tdsTotalTax: tdsCalculation.totalTax,
        tdsMonthlyDeduction: tdsCalculation.monthlyDeduction,
        tdsCumulativeDeduction: tdsCalculation.cumulativeDeduction,

        // Summary
        totalDeductions:
          pfCalculation.employeeContribution +
          esiCalculation.employeeContribution +
          ptCalculation.amount +
          tdsCalculation.monthlyDeduction,

        netSalary:
          monthlyEarnings -
          (pfCalculation.employeeContribution +
            esiCalculation.employeeContribution +
            ptCalculation.amount +
            tdsCalculation.monthlyDeduction),

        calculatedBy: req.user._id,
      });

      await compliance.save();
      complianceRecords.push(compliance);

      // Update payroll with compliance details
      await Payroll.findByIdAndUpdate(currentPayroll._id, {
        pfDeduction: pfCalculation.employeeContribution,
        esiDeduction: esiCalculation.employeeContribution,
        ptDeduction: ptCalculation.amount,
        tdsDeduction: tdsCalculation.monthlyDeduction,
        complianceCalculation: compliance._id,
      });
    }

    await manualAuditLog(
      req.user._id,
      tenantId || req.user.tenantId,
      'CREATE',
      'ComplianceCalculation',
      null,
      { employeeCount: complianceRecords.length, month, year },
      `Calculated compliance for ${complianceRecords.length} employees in ${month}/${year}`
    );

    res.status(201).json({
      message: `Compliance calculated for ${complianceRecords.length} employees`,
      data: complianceRecords,
      summary: {
        totalEmployees: complianceRecords.length,
        totalPFDeduction: complianceRecords.reduce((sum, c) => sum + c.pfContribution, 0),
        totalESIDeduction: complianceRecords.reduce((sum, c) => sum + c.esiContribution, 0),
        totalPTDeduction: complianceRecords.reduce((sum, c) => sum + c.ptAmount, 0),
        totalTDSDeduction: complianceRecords.reduce(
          (sum, c) => sum + c.tdsMonthlyDeduction,
          0
        ),
        totalDeductions: complianceRecords.reduce((sum, c) => sum + c.totalDeductions, 0),
      },
    });
  } catch (error) {
    console.error('Error calculating compliance:', error);
    res.status(500).json({ message: 'Error calculating compliance', error: error.message });
  }
};

/**
 * Calculate PF (Provident Fund) contributions
 */
function calculatePF(monthlyEarnings, cumulativeEarnings, config) {
  const pfConfig = config.pf;
  const basicPlusDearness = monthlyEarnings; // Assuming full salary is eligible

  // PF has a monthly ceiling of Rs. 15,000 (max contribution)
  const pfEligibleSalary = Math.min(basicPlusDearness, 15000);

  const employeeContribution = (pfEligibleSalary * pfConfig.employeeContributionRate) / 100;
  const employerContribution = (pfEligibleSalary * pfConfig.employerContributionRate) / 100;

  // Breakdown of employee contribution
  const pensionFund = (employeeContribution * pfConfig.pensionContributionRate) / 100;
  const adminCharge = (pfEligibleSalary * pfConfig.adminChargeRate) / 100;
  const insuranceCharge = (pfEligibleSalary * pfConfig.insuranceChargeRate) / 100;

  return {
    employeeContribution,
    employerContribution,
    pensionFund,
    adminCharge,
    insuranceCharge,
    exemption: false,
  };
}

/**
 * Calculate ESI (Employees' State Insurance) contributions
 */
function calculateESI(monthlyEarnings, config) {
  const esiConfig = config.esi;

  // ESI is applicable only if salary is less than Rs. 21,000 per month
  const eligible = monthlyEarnings < esiConfig.salaryLimit;

  if (!eligible) {
    return {
      employeeContribution: 0,
      employerContribution: 0,
      eligible: false,
    };
  }

  const employeeContribution = (monthlyEarnings * esiConfig.employeeContributionRate) / 100;
  const employerContribution = (monthlyEarnings * esiConfig.employerContributionRate) / 100;

  return {
    employeeContribution,
    employerContribution,
    eligible: true,
  };
}

/**
 * Calculate Professional Tax (PT) - State-wise
 */
function calculateProfessionalTax(monthlyEarnings, state, config) {
  const ptStates = config.professionalTax;

  // Find state-wise configuration
  let stateConfig = ptStates.find((s) => s.state.toUpperCase() === state.toUpperCase());

  // Default to general slab if state not found
  if (!stateConfig) {
    stateConfig = ptStates.find((s) => s.state === 'Default');
  }

  if (!stateConfig) {
    return { amount: 0, state: 'Unknown', slab: null };
  }

  // Find applicable slab
  let applicableSlab = null;
  for (let slab of stateConfig.slabs) {
    if (monthlyEarnings >= slab.minAmount && monthlyEarnings <= slab.maxAmount) {
      applicableSlab = slab;
      break;
    }
  }

  const amount = applicableSlab ? applicableSlab.taxAmount : 0;

  return {
    amount,
    state: stateConfig.state,
    slab: applicableSlab,
  };
}

/**
 * Calculate TDS (Tax Deducted at Source) - India compliance
 */
function calculateTDS(cumulativeEarnings, pan, lifeInsurancePremium, config) {
  const tdsConfig = config.tds;

  // Apply standard deduction (Rs. 2,50,000)
  const deductibleIncome = Math.max(0, cumulativeEarnings - tdsConfig.standardDeduction);

  // Find applicable tax slab
  let applicableSlab = null;
  const slabs = tdsConfig.slabs.sort((a, b) => a.minAmount - b.minAmount);

  for (let slab of slabs) {
    if (deductibleIncome >= slab.minAmount) {
      if (!slab.maxAmount || deductibleIncome <= slab.maxAmount) {
        applicableSlab = slab;
      }
    }
  }

  // Calculate tax on income
  let taxAmount = 0;
  if (applicableSlab) {
    taxAmount = (deductibleIncome * applicableSlab.taxRate) / 100;
  }

  // Add surcharge (15% on income above Rs. 1 Crore)
  let surcharge = 0;
  if (deductibleIncome > tdsConfig.surcharge.applicableAbove) {
    surcharge = (taxAmount * tdsConfig.surcharge.rate) / 100;
  }

  // Calculate tax + surcharge
  const taxPlusSurcharge = taxAmount + surcharge;

  // Add health and education cess (4% on tax + surcharge)
  const cess = (taxPlusSurcharge * tdsConfig.healthEducationCess.rate) / 100;

  const totalTax = taxPlusSurcharge + cess;

  // Calculate monthly deduction (spread over the year)
  const monthsRemaining = 12; // Assuming calculation at start of FY
  const monthlyDeduction = Math.floor(totalTax / monthsRemaining);

  // Rounding to nearest rupee
  const roundedMonthlyDeduction = Math.round(monthlyDeduction);

  return {
    cumulativeTaxable: cumulativeEarnings,
    standardDeduction: tdsConfig.standardDeduction,
    income: deductibleIncome,
    slabApplied: applicableSlab,
    taxAmount: Math.round(taxAmount),
    surcharge: Math.round(surcharge),
    cess: Math.round(cess),
    totalTax: Math.round(totalTax),
    monthlyDeduction: roundedMonthlyDeduction,
    cumulativeDeduction: roundedMonthlyDeduction * 12, // Will be updated as year progresses
  };
}

/**
 * Get compliance records for audit trail
 */
exports.getComplianceRecords = async (req, res) => {
  try {
    const { month, year, employeeId, limit = 50, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (employeeId) query.employee = employeeId;

    const records = await ComplianceCalculation.find(query)
      .populate('employee', 'name employeeCode')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await ComplianceCalculation.countDocuments(query);

    res.json({ data: records, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching compliance records' });
  }
};

/**
 * Get compliance summary for a month
 */
exports.getComplianceSummary = async (req, res) => {
  try {
    const { month, year } = req.params;

    const records = await ComplianceCalculation.find({
      tenantId: req.user.tenantId,
      month: parseInt(month),
      year: parseInt(year),
    }).populate('employee', 'name employeeCode department');

    const summary = {
      month: parseInt(month),
      year: parseInt(year),
      totalEmployees: records.length,
      totalEarnings: records.reduce((sum, r) => sum + r.monthlyEarnings, 0),
      totalDeductions: records.reduce((sum, r) => sum + r.totalDeductions, 0),
      totalNetSalary: records.reduce((sum, r) => sum + r.netSalary, 0),
      pfDetails: {
        employeeContribution: records.reduce((sum, r) => sum + r.pfContribution, 0),
        employerContribution: records.reduce((sum, r) => sum + r.pfEmployerContribution, 0),
      },
      esiDetails: {
        employeeContribution: records.reduce((sum, r) => sum + r.esiContribution, 0),
        employerContribution: records.reduce((sum, r) => sum + r.esiEmployerContribution, 0),
        eligibleEmployees: records.filter((r) => r.esiEligible).length,
      },
      ptDetails: {
        totalPT: records.reduce((sum, r) => sum + r.ptAmount, 0),
      },
      tdsDetails: {
        totalTDS: records.reduce((sum, r) => sum + r.tdsMonthlyDeduction, 0),
      },
      records,
    };

    res.json({ data: summary });
  } catch (error) {
    res.status(500).json({ message: 'Error generating compliance summary' });
  }
};

/**
 * Get annual compliance report (FY-wise)
 */
exports.getAnnualComplianceReport = async (req, res) => {
  try {
    const { financialYear, employeeId } = req.params;

    const query = {
      tenantId: req.user.tenantId,
      financialYear,
    };

    if (employeeId) {
      query.employee = employeeId;
    }

    const records = await ComplianceCalculation.find(query)
      .populate('employee', 'name employeeCode pan')
      .sort({ month: 1, year: 1 });

    // Group by employee
    const byEmployee = {};
    records.forEach((record) => {
      const empId = record.employee._id.toString();
      if (!byEmployee[empId]) {
        byEmployee[empId] = {
          employee: record.employee,
          months: [],
          totalEarnings: 0,
          totalPF: 0,
          totalESI: 0,
          totalPT: 0,
          totalTDS: 0,
          totalDeductions: 0,
          totalNetSalary: 0,
        };
      }

      byEmployee[empId].months.push(record);
      byEmployee[empId].totalEarnings += record.monthlyEarnings;
      byEmployee[empId].totalPF += record.pfContribution + record.pfEmployerContribution;
      byEmployee[empId].totalESI +=
        record.esiContribution + record.esiEmployerContribution;
      byEmployee[empId].totalPT += record.ptAmount;
      byEmployee[empId].totalTDS += record.tdsMonthlyDeduction;
      byEmployee[empId].totalDeductions += record.totalDeductions;
      byEmployee[empId].totalNetSalary += record.netSalary;
    });

    res.json({
      data: {
        financialYear,
        summary: {
          totalEmployees: Object.keys(byEmployee).length,
          totalEarningsAllEmployees: Object.values(byEmployee).reduce(
            (sum, emp) => sum + emp.totalEarnings,
            0
          ),
          totalPFAllEmployees: Object.values(byEmployee).reduce(
            (sum, emp) => sum + emp.totalPF,
            0
          ),
          totalTDSAllEmployees: Object.values(byEmployee).reduce(
            (sum, emp) => sum + emp.totalTDS,
            0
          ),
        },
        byEmployee: Object.values(byEmployee),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error generating annual report' });
  }
};

/**
 * Update tax configuration
 */
exports.updateTaxConfiguration = async (req, res) => {
  try {
    const { financialYear, tdsSlabs, pfConfig, esiConfig, ptStates } = req.body;

    let config = await TaxSlabConfig.findOne({
      tenantId: req.user.tenantId,
      financialYear,
    });

    if (!config) {
      config = new TaxSlabConfig({
        tenantId: req.user.tenantId,
        financialYear,
      });
    }

    if (tdsSlabs) config.tds.slabs = tdsSlabs;
    if (pfConfig) config.pf = { ...config.pf, ...pfConfig };
    if (esiConfig) config.esi = { ...config.esi, ...esiConfig };
    if (ptStates) config.professionalTax = ptStates;

    config.approvedBy = req.user._id;
    config.approvalDate = new Date();

    await config.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'TaxSlabConfig',
      config._id,
      null,
      `Updated tax configuration for FY ${financialYear}`
    );

    res.json({ message: 'Tax configuration updated', data: config });
  } catch (error) {
    res.status(500).json({ message: 'Error updating tax configuration' });
  }
};
