import React, { useState, useEffect } from 'react';
import { TableCard } from '../../components/DataTable';
import { LineChart, BarChart, PieChart } from '../../components/Charts';
import api from '../../utils/api';

const PayrollAnalyticsDashboard = () => {
  const [costTrends, setCostTrends] = useState(null);
  const [components, setComponents] = useState(null);
  const [deductions, setDeductions] = useState(null);
  const [taxAnalysis, setTaxAnalysis] = useState(null);
  const [salaryIncreases, setSalaryIncreases] = useState(null);
  const [overtime, setOvertime] = useState(null);
  const [deptComparison, setDeptComparison] = useState(null);
  const [variance, setVariance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    const fetchPayrollAnalytics = async () => {
      try {
        setLoading(true);
        const [cost, comp, ded, tax, inc, ov, dept, var_data] = await Promise.all([
          api.get('/analytics/payroll/cost-trends?months=12'),
          api.get('/analytics/payroll/salary-components'),
          api.get('/analytics/payroll/deduction-analysis'),
          api.get('/analytics/payroll/tax-analysis?year=2024'),
          api.get('/analytics/payroll/salary-increase-impact'),
          api.get('/analytics/payroll/overtime-bonus-analysis'),
          api.get('/analytics/payroll/department-comparison'),
          api.get('/analytics/payroll/variance-analysis'),
        ]);

        setCostTrends(cost.data);
        setComponents(comp.data);
        setDeductions(ded.data);
        setTaxAnalysis(tax.data);
        setSalaryIncreases(inc.data);
        setOvertime(ov.data);
        setDeptComparison(dept.data);
        setVariance(var_data.data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPayrollAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'components', label: 'Components', icon: '💰' },
    { id: 'deductions', label: 'Deductions', icon: '📉' },
    { id: 'tax', label: 'Tax Analysis', icon: '🧮' },
    { id: 'increases', label: 'Salary Increases', icon: '📈' },
    { id: 'overtime', label: 'Overtime & Bonus', icon: '⏰' },
    { id: 'department', label: 'By Department', icon: '🏢' },
    { id: 'variance', label: 'Variance', icon: '🎯' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Payroll Analytics</h1>
          <p className="text-gray-600 mt-2">Financial analysis and payroll insights</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 p-2 mb-8 overflow-x-auto">
          <div className="flex gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap text-sm font-medium transition-colors ${
                  selectedTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overview */}
        {selectedTab === 'overview' && costTrends && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total Gross Salary</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(costTrends.totalGrossSalary / 100000).toFixed(2)}L
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Net Salary</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(costTrends.totalNetSalary / 100000).toFixed(2)}L
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg Gross Salary</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(costTrends.avgGrossSalary / 1000).toFixed(0)}K
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Employees</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {costTrends.employeeCount}
                </p>
              </TableCard>
            </div>

            {costTrends.monthlyTrend && (
              <TableCard title="Payroll Cost Trends (Last 12 Months)">
                <LineChart
                  data={costTrends.monthlyTrend.map(d => ({
                    month: `${d.month}/${d.year}`,
                    value: d.totalGross
                  }))}
                  xKey="month"
                  yKey="value"
                  color="#2563eb"
                />
              </TableCard>
            )}
          </div>
        )}

        {/* Components */}
        {selectedTab === 'components' && components && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Salary Component Breakdown">
                {components.components?.length > 0 && (
                  <BarChart
                    data={components.components.map(c => ({
                      name: c.name,
                      value: c.total
                    }))}
                    xKey="name"
                    yKey="value"
                    color="#2563eb"
                  />
                )}
              </TableCard>

              <TableCard title="Component Percentages">
                {components.components?.length > 0 && (
                  <PieChart
                    data={components.components.map(c => ({
                      label: c.name,
                      value: c.percentage
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>
            </div>

            {components.components?.length > 0 && (
              <TableCard title="Component Details">
                <div className="space-y-3">
                  {components.components.map((comp, idx) => (
                    <div key={idx} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-semibold text-gray-900">{comp.name}</p>
                        <p className="text-sm text-gray-500">{comp.percentage.toFixed(2)}% of total</p>
                      </div>
                      <span className="text-2xl font-bold text-gray-900">₹{(comp.total / 100000).toFixed(2)}L</span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Deductions */}
        {selectedTab === 'deductions' && deductions && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TableCard title="Deduction Breakdown">
                {deductions.deductions?.length > 0 && (
                  <BarChart
                    data={deductions.deductions.map(d => ({
                      name: d.name,
                      value: d.total
                    }))}
                    xKey="name"
                    yKey="value"
                    color="#ef4444"
                  />
                )}
              </TableCard>

              <TableCard title="Deduction Percentages">
                {deductions.deductions?.length > 0 && (
                  <PieChart
                    data={deductions.deductions.map(d => ({
                      label: d.name,
                      value: d.percentage
                    }))}
                    xKey="label"
                    yKey="value"
                  />
                )}
              </TableCard>
            </div>

            {deductions.deductions?.length > 0 && (
              <TableCard title="Deduction Details">
                <div className="space-y-3">
                  {deductions.deductions.map((ded, idx) => (
                    <div key={idx} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-semibold text-gray-900">{ded.name}</p>
                        <p className="text-sm text-gray-500">{ded.percentage.toFixed(2)}% of deductions</p>
                      </div>
                      <span className="text-2xl font-bold text-red-600">₹{(ded.total / 1000).toFixed(0)}K</span>
                    </div>
                  ))}
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Tax Analysis */}
        {selectedTab === 'tax' && taxAnalysis && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total Tax Collected</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(taxAnalysis.totalTax / 1000).toFixed(0)}K
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg Tax Per Employee</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(taxAnalysis.avgTax / 1000).toFixed(0)}K
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Effective Tax Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(taxAnalysis.effectiveTaxRate || 0).toFixed(2)}%
                </p>
              </TableCard>
            </div>

            {taxAnalysis.monthlyTrend && (
              <TableCard title="Monthly Tax Collection">
                <LineChart
                  data={taxAnalysis.monthlyTrend.map(d => ({
                    month: `${d.month}/${d.year}`,
                    value: d.totalTax
                  }))}
                  xKey="month"
                  yKey="value"
                  color="#f59e0b"
                />
              </TableCard>
            )}

            {taxAnalysis.taxBrackets && (
              <TableCard title="Tax Bracket Distribution">
                <BarChart
                  data={Object.entries(taxAnalysis.taxBrackets).map(([bracket, count]) => ({
                    name: bracket,
                    value: count
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#8b5cf6"
                />
              </TableCard>
            )}
          </div>
        )}

        {/* Salary Increases */}
        {selectedTab === 'increases' && salaryIncreases && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">YoY Growth %</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {(salaryIncreases.yoyGrowthPercent || 0).toFixed(2)}%
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Avg Increase Amount</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(salaryIncreases.avgIncreaseAmount / 1000).toFixed(0)}K
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Budget Impact</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(salaryIncreases.totalBudgetImpact / 100000).toFixed(2)}L
                </p>
              </TableCard>
            </div>

            {salaryIncreases.comparisonByMonth && (
              <TableCard title="Current Year vs Previous Year">
                <LineChart
                  data={salaryIncreases.comparisonByMonth.map(d => ({
                    month: d.month,
                    value: d.currentYear
                  }))}
                  xKey="month"
                  yKey="value"
                  color="#10b981"
                />
              </TableCard>
            )}
          </div>
        )}

        {/* Overtime & Bonus */}
        {selectedTab === 'overtime' && overtime && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TableCard>
                <p className="text-sm text-gray-600">Total Overtime Hours</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {Math.round(overtime.totalOvertimeHours)}
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Total Bonus Amount</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{(overtime.totalBonus / 1000).toFixed(0)}K
                </p>
              </TableCard>
              <TableCard>
                <p className="text-sm text-gray-600">Employees w/ Overtime</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {overtime.employeesWithOvertime}
                </p>
              </TableCard>
            </div>
          </div>
        )}

        {/* Department Comparison */}
        {selectedTab === 'department' && deptComparison && (
          <div className="space-y-6">
            <TableCard title="Department Salary Comparison">
              {deptComparison.departments?.length > 0 && (
                <BarChart
                  data={deptComparison.departments.map(d => ({
                    name: d.departmentName,
                    value: d.totalSalary
                  }))}
                  xKey="name"
                  yKey="value"
                  color="#06b6d4"
                />
              )}
            </TableCard>

            {deptComparison.departments?.length > 0 && (
              <TableCard title="Department Details">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Department</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Employees</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Total Salary</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold">Avg Salary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deptComparison.departments.map((dept, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium">{dept.departmentName}</td>
                          <td className="px-6 py-4">{dept.employeeCount}</td>
                          <td className="px-6 py-4">₹{(dept.totalSalary / 1000).toFixed(0)}K</td>
                          <td className="px-6 py-4">₹{(dept.avgSalary / 1000).toFixed(0)}K</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TableCard>
            )}
          </div>
        )}

        {/* Variance Analysis */}
        {selectedTab === 'variance' && variance && (
          <div className="space-y-6">
            {variance.outliers?.length > 0 ? (
              <TableCard title="Salary Variance Analysis">
                <div className="space-y-3">
                  {variance.outliers.map((outlier, idx) => (
                    <div key={idx} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border-l-4 border-yellow-400">
                      <div>
                        <p className="font-semibold text-gray-900">{outlier.employeeName}</p>
                        <p className="text-sm text-gray-500">{outlier.adjustment > 0 ? 'Positive' : 'Negative'} Adjustment</p>
                      </div>
                      <span className={`text-2xl font-bold ${outlier.adjustment > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ₹{Math.abs(outlier.adjustment / 1000).toFixed(0)}K
                      </span>
                    </div>
                  ))}
                </div>
              </TableCard>
            ) : (
              <TableCard title="Variance Analysis">
                <p className="text-center text-gray-500 py-8">No significant salary variances detected</p>
              </TableCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PayrollAnalyticsDashboard;
