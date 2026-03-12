import React from 'react';

export const LineChart = ({ 
  data, 
  title, 
  height = 300, 
  xKey = 'month', 
  yKey = 'value',
  color = '#2563eb' 
}) => {
  if (!data || data.length === 0) {
    return <div className="text-center py-8 text-gray-500">No data available</div>;
  }

  const maxValue = Math.max(...data.map(d => parseFloat(d[yKey]) || 0));
  const chartHeight = height - 60;
  const canvasWidth = (data.length - 1) * 60 + 40;

  const points = data.map((d, idx) => {
    const x = 20 + idx * 60;
    const y = chartHeight - (parseFloat(d[yKey]) / maxValue) * (chartHeight - 20);
    return { x, y, value: d[yKey] };
  });

  const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="bg-white rounded-lg p-4">
      {title && <h4 className="text-sm font-semibold text-gray-900 mb-4">{title}</h4>}
      <div className="overflow-x-auto">
        <svg width={canvasWidth} height={height} className="mx-auto">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((line) => (
            <line
              key={`h-${line}`}
              x1="0"
              y1={height - 60 - line * (chartHeight - 20)}
              x2={canvasWidth}
              y2={height - 60 - line * (chartHeight - 20)}
              stroke="#e5e7eb"
              strokeDasharray="4"
            />
          ))}

          {/* Line */}
          <path
            d={pathD}
            stroke={color}
            strokeWidth="2"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />

          {/* Points */}
          {points.map((p, idx) => (
            <circle
              key={`point-${idx}`}
              cx={p.x}
              cy={p.y}
              r="4"
              fill={color}
            />
          ))}

          {/* Y-axis */}
          <line x1="20" y1="20" x2="20" y2={chartHeight} stroke="#d1d5db" strokeWidth="2" />
          {/* X-axis */}
          <line x1="20" y1={chartHeight} x2={canvasWidth} y2={chartHeight} stroke="#d1d5db" strokeWidth="2" />

          {/* X labels */}
          {data.map((d, idx) => (
            <text
              key={`label-${idx}`}
              x={20 + idx * 60}
              y={chartHeight + 20}
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {d[xKey]}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
};

export const BarChart = ({ 
  data, 
  title, 
  height = 300, 
  xKey = 'name', 
  yKey = 'value',
  color = '#2563eb' 
}) => {
  if (!data || data.length === 0) {
    return <div className="text-center py-8 text-gray-500">No data available</div>;
  }

  const maxValue = Math.max(...data.map(d => parseFloat(d[yKey]) || 0));
  const barWidth = 40;
  const chartHeight = height - 60;
  const svgWidth = Math.max(data.length * (barWidth + 20) + 40, 400);

  return (
    <div className="bg-white rounded-lg p-4">
      {title && <h4 className="text-sm font-semibold text-gray-900 mb-4">{title}</h4>}
      <div className="overflow-x-auto">
        <svg width={svgWidth} height={height} className="mx-auto">
          {/* Y-axis labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((line) => {
            const labelValue = (line * maxValue).toFixed(0);
            return (
              <text
                key={`y-label-${line}`}
                x="10"
                y={chartHeight - line * (chartHeight - 20) + 5}
                textAnchor="end"
                fontSize="11"
                fill="#6b7280"
              >
                {labelValue}
              </text>
            );
          })}

          {/* Bars */}
          {data.map((d, idx) => {
            const barHeight = (parseFloat(d[yKey]) / maxValue) * (chartHeight - 20);
            const x = 30 + idx * (barWidth + 20);
            const y = chartHeight - barHeight;

            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={color}
                  rx="4"
                />
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                >
                  {d[xKey]}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1="25" y1="20" x2="25" y2={chartHeight} stroke="#d1d5db" strokeWidth="2" />
          <line x1="25" y1={chartHeight} x2={svgWidth} y2={chartHeight} stroke="#d1d5db" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};

export const PieChart = ({ 
  data, 
  title, 
  size = 200,
  xKey = 'label',
  yKey = 'value'
}) => {
  if (!data || data.length === 0) {
    return <div className="text-center py-8 text-gray-500">No data available</div>;
  }

  const total = data.reduce((sum, d) => sum + parseFloat(d[yKey]), 0);
  const colors = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  let currentAngle = -90;
  const slices = data.map((d, idx) => {
    const value = parseFloat(d[yKey]);
    const percentage = (value / total) * 100;
    const angle = (percentage / 100) * 360;

    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = size + size * Math.cos(startRad);
    const y1 = size + size * Math.sin(startRad);
    const x2 = size + size * Math.cos(endRad);
    const y2 = size + size * Math.sin(endRad);

    const largeArc = angle > 180 ? 1 : 0;

    const pathData = [
      `M ${size} ${size}`,
      `L ${x1} ${y1}`,
      `A ${size} ${size} 0 ${largeArc} 1 ${x2} ${y2}`,
      'Z'
    ].join(' ');

    currentAngle = endAngle;

    return { pathData, color: colors[idx % colors.length], label: d[xKey], percentage };
  });

  return (
    <div className="flex flex-col items-center gap-4">
      {title && <h4 className="text-sm font-semibold text-gray-900">{title}</h4>}
      <svg width={size * 2} height={size * 2} viewBox={`0 0 ${size * 2} ${size * 2}`}>
        {slices.map((slice, idx) => (
          <path key={idx} d={slice.pathData} fill={slice.color} />
        ))}
      </svg>
      <div className="flex flex-wrap gap-4 justify-center">
        {slices.map((slice, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: slice.color }}></div>
            <span className="text-xs text-gray-700">{slice.label} ({slice.percentage.toFixed(1)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LineChart;
