
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Ingredient } from '../types';

interface MacrosChartProps {
  ingredients: Ingredient[];
  palette: any;
}

const MacrosChart: React.FC<MacrosChartProps> = ({ ingredients, palette }) => {
  const totals = ingredients.reduce((acc, curr) => ({
    protein: acc.protein + curr.protein,
    carbs: acc.carbs + curr.carbs,
    fat: acc.fat + curr.fat,
  }), { protein: 0, carbs: 0, fat: 0 });

  const data = [
    { name: 'Protein', value: totals.protein, color: '#3B82F6' },
    { name: 'Carbs', value: totals.carbs, color: '#10B981' },
    { name: 'Fat', value: totals.fat, color: '#F59E0B' },
  ].filter(d => d.value > 0);

  if (data.length === 0) return (
    <div className="flex items-center justify-center h-48 text-white/40 italic">
      No data to display
    </div>
  );

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={8}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '12px', color: '#fff' }}
            itemStyle={{ color: '#fff' }}
          />
          <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MacrosChart;
