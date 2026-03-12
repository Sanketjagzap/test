import { useState, useEffect } from 'react';
import api from '../../utils/api';

export default function PayrollCompliance() {
  const [payrolls, setPayrolls] = useState([]);
  const [compliances, setCompliances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchPayrolls();
  }, [month, year]);

  const fetchPayrolls = async () => {
    try {
      const response = await api.get(`/payroll?month=${month}&year=${year}&status=approved`);
      setPayrolls(response.data.payrolls || []);
    } catch (error) {
      console.error('Error fetching payrolls:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateCompliance = async () => {
    try {
      for (const payroll of payrolls) {
        await api.post('/compliance/calculate', {
          payrollId: payroll._id,
          month,
          year
        });
      }
      alert('Compliance calculations completed for all payroll records');
      fetchPayrolls();
    } catch (error) {
      console.error('Error calculating compliance:', error);
      alert(error.response?.data?.message || 'Error calculating compliance');
    }
  };

  const generateBankTransferFile = async () => {
    try {
      const payrollIds = payrolls.map(p => p._id);
      const response = await api.post('/bank-transfer/generate', {
        month,
        year,
        fileFormat: 'NEFT',
        payrollIds
      });
      alert('Bank transfer file generated successfully');
    } catch (error) {
      console.error('Error generating bank transfer:', error);
      alert(error.response?.data?.message || 'Error generating file');
    }
  };

  return (
    <div className="p-6 space-y-6 bg-white rounded-lg shadow">
      <h2 className="text-3xl font-bold">Payroll Compliance & Settlement</h2>

      {/* Month/Year selector */}
      <div className="flex gap-4">
        <input
          type="number"
          min="1" max="12"
          value={month}
          onChange={(e) => setMonth(parseInt(e.target.value))}
          className="px-3 py-2 border rounded"
          placeholder="Month"
        />
        <input
          type="number"
          min="2020"
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
          className="px-3 py-2 border rounded"
          placeholder="Year"
        />
      </div>

      {/* Action buttons */}
      <div className="flex gap-4">
        <button
          onClick={calculateCompliance}
          className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
        >
          Calculate Compliance
        </button>
        <button
          onClick={generateBankTransferFile}
          className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium"
        >
          Generate Bank Transfer File
        </button>
      </div>

      {/* Payroll summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="p-4 bg-blue-50 rounded">
          <p className="text-gray-600 text-sm">Total Employees</p>
          <p className="text-2xl font-bold mb-1">{payrolls.length}</p>
        </div>
        <div className="p-4 bg-green-50 rounded">
          <p className="text-gray-600 text-sm">Total Gross</p>
          <p className="text-2xl font-bold">
            ₹{payrolls.reduce((sum, p) => sum + (p.grossEarnings || 0), 0).toLocaleString()}
          </p>
        </div>
        <div className="p-4 bg-yellow-50 rounded">
          <p className="text-gray-600 text-sm">Total Deductions</p>
          <p className="text-2xl font-bold">
            ₹{payrolls.reduce((sum, p) => sum + (p.totalDeductions || 0), 0).toLocaleString()}
          </p>
        </div>
        <div className="p-4 bg-purple-50 rounded">
          <p className="text-gray-600 text-sm">Total Net Payable</p>
          <p className="text-2xl font-bold">
            ₹{payrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Payrolls list*/}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left">Employee</th>
              <th className="px-4 py-3 text-right">Gross</th>
              <th className="px-4 py-3 text-right">PF</th>
              <th className="px-4 py-3 text-right">ESI</th>
              <th className="px-4 py-3 text-right">PT</th>
              <th className="px-4 py-3 text-right">TDS</th>
              <th className="px-4 py-3 text-right">Net</th>
              <th className="px-4 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {payrolls.map(payroll => (
              <tr key={payroll._id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">{payroll.employee?.firstName} {payroll.employee?.lastName}</td>
                <td className="px-4 py-3 text-right">₹{payroll.grossEarnings?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">₹{payroll.pf?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">₹{payroll.esi?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">₹{payroll.professionalTax?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right">₹{payroll.tds?.toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-bold">₹{payroll.netSalary?.toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    payroll.status === 'paid' ? 'bg-green-100 text-green-800' :
                    payroll.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {payroll.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {loading && <p className="text-center text-gray-500">Loading...</p>}
    </div>
  );
}
