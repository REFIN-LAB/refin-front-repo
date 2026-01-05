'use client';

import React, { useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  ChartOptions,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Search } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const COLORS = {
  primary: '#184EBC',
  primaryLight: '#E8EDF8',
  secondary: '#64748b',
  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
  chart: ['#184EBC', '#38BDF8', '#818CF8', '#C084FC', '#FB7185']
};

const formatCurrency = (amount: number) => {
  if (!amount || amount === 0) return '-';
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  
  const trillion = Math.floor(absAmount / 1000000000000);
  const billion = Math.floor((absAmount % 1000000000000) / 100000000);
  
  let result = '';
  if (trillion > 0) result += `${trillion}조 `;
  if (billion > 0) result += `${billion.toLocaleString()}억`;
  if (trillion === 0 && billion === 0) result = `${absAmount.toLocaleString()}원`;
  else result += '원';

  return (isNegative ? '-' : '') + result;
};

const shortenNumber = (value: number) => {
  const absValue = Math.abs(value);
  if (absValue >= 1000000000000) return (value / 1000000000000).toFixed(1) + '조';
  if (absValue >= 100000000) return (value / 100000000).toFixed(0) + '억';
  if (absValue >= 10000) return (value / 10000).toFixed(0) + '만';
  return value.toString();
};

const commonChartOptions: ChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
      align: 'end' as const,
      labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 6, font: { size: 11 } },
    },
    tooltip: {
      backgroundColor: '#1e293b',
      padding: 10,
      cornerRadius: 6,
    }
  },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#94a3b8' } },
    y: {
      grid: { color: '#f1f5f9' },
      ticks: { 
        font: { size: 10 }, 
        color: '#94a3b8',
        callback: (value) => shortenNumber(value as number)
      },
      border: { display: false }
    }
  }
};

export default function Home() {
  const [stockCode, setStockCode] = useState('005930');
  const [startYear, setStartYear] = useState('2022');
  const [endYear, setEndYear] = useState('2023');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('summary');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get('http://localhost:3000/dart/indicators', {
        params: { stock_code: stockCode, start_year: startYear, end_year: endYear },
      });
      setData(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || '데이터를 가져오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const timeLabels = data ? Object.keys(data).sort() : [];
  const latestKey = timeLabels[timeLabels.length - 1];

  const summaryGrowthData = {
    labels: timeLabels,
    datasets: [
      { label: '매출액증가율', data: timeLabels.map((t) => parseFloat(data[t]?.indicators?.['매출액증가율'] || 0)), borderColor: COLORS.primary, backgroundColor: COLORS.primary, borderWidth: 2, tension: 0.2, pointRadius: 0 },
      { label: '영업이익증가율', data: timeLabels.map((t) => parseFloat(data[t]?.indicators?.['영업이익증가율'] || 0)), borderColor: COLORS.danger, backgroundColor: COLORS.danger, borderWidth: 2, tension: 0.2, pointRadius: 0 },
    ],
  };

  const cashFlowData = {
    labels: timeLabels,
    datasets: [
      { label: '영업활동', data: timeLabels.map((t) => data[t]?.cash_flow?.operating || 0), backgroundColor: COLORS.success },
      { label: '투자활동', data: timeLabels.map((t) => data[t]?.cash_flow?.investing || 0), backgroundColor: COLORS.danger },
      { label: '재무활동', data: timeLabels.map((t) => data[t]?.cash_flow?.financing || 0), backgroundColor: COLORS.primary },
    ],
  };

  const revenueCompositionData = (timeLabel: string) => {
    const d = data[timeLabel]?.income_statement || {};
    return {
      labels: ['매출원가', '판관비', '영업이익'],
      datasets: [{
        data: [d.cost_of_sales || 0, d.selling_admin_expenses || 0, d.operating_profit || 0],
        backgroundColor: [COLORS.secondary + '40', COLORS.warning + '80', COLORS.primary],
        borderWidth: 0,
      }]
    };
  };

  const tabClass = (tabName: string) =>
    `px-4 py-4 text-sm font-bold transition-all border-b-2 mr-8 ${
      activeTab === tabName ? 'border-[#184EBC] text-[#184EBC]' : 'border-transparent text-slate-400 hover:text-slate-600'
    }`;

  const ChartCard = ({ title, children, className = '' }: { title: string, children: React.ReactNode, className?: string }) => (
    <div className={`bg-white p-6 rounded-2xl border border-slate-100 shadow-sm ${className}`}>
      <h3 className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-wider">{title}</h3>
      <div className="h-64 w-full relative">{children}</div>
    </div>
  );

  const TableCard = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm mt-6 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-50">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-full inline-block align-middle">
          {children}
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    if (!data) return null;

    switch (activeTab) {
      case 'summary':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-500">
            <ChartCard title="성장성 (YoY)">
              <Line data={summaryGrowthData} options={{...commonChartOptions, scales: { ...commonChartOptions.scales, y: { ...commonChartOptions.scales?.y, ticks: { ...commonChartOptions.scales?.y?.ticks, callback: (v) => v + '%' } } } }} />
            </ChartCard>
            <ChartCard title="수익성 (이익률)">
              <Bar 
                data={{
                  labels: timeLabels,
                  datasets: [
                    { label: 'ROE', data: timeLabels.map(t => parseFloat(data[t]?.indicators?.['자기자본이익률(ROE)'] || 0)), backgroundColor: COLORS.primary + 'CC' },
                    { label: '영업이익률', data: timeLabels.map(t => parseFloat(data[t]?.indicators?.['매출액영업이익률'] || 0)), backgroundColor: COLORS.chart[1] }
                  ]
                }} 
                options={{...commonChartOptions, scales: { ...commonChartOptions.scales, y: { ...commonChartOptions.scales?.y, ticks: { ...commonChartOptions.scales?.y?.ticks, callback: (v) => v + '%' } } } }}
              />
            </ChartCard>
          </div>
        );

      case 'income':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <ChartCard title="매출 추이" className="md:col-span-2">
                <Line 
                  data={{
                    labels: timeLabels,
                    datasets: [
                      { label: '매출액', data: timeLabels.map(t => data[t]?.income_statement?.revenue || 0), borderColor: COLORS.secondary, borderWidth: 2, tension: 0.1 },
                      { label: '영업이익', data: timeLabels.map(t => data[t]?.income_statement?.operating_profit || 0), borderColor: COLORS.primary, borderWidth: 3, tension: 0.1 }
                    ]
                  }} 
                  options={commonChartOptions} 
                />
              </ChartCard>
              <ChartCard title={`비용 구조 (${latestKey})`}>
                <div className="flex items-center justify-center h-full">
                  <div className="w-40"><Doughnut data={revenueCompositionData(latestKey)} options={{ ...commonChartOptions, plugins: { ...commonChartOptions.plugins, legend: { position: 'bottom' } } }} /></div>
                </div>
              </ChartCard>
            </div>
            <TableCard title="손익계산서 상세">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">항목</th>
                    {timeLabels.map(t => <th key={t} className="px-6 py-4 text-right text-xs font-bold text-slate-900 uppercase">{t}</th>)}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  <tr className="hover:bg-slate-50 transition-colors"><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">매출액</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-[#184EBC]">{formatCurrency(data[t]?.income_statement?.revenue)}</td>)}</tr>
                  <tr className="hover:bg-slate-50 transition-colors"><td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">매출원가</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right text-slate-600">{formatCurrency(data[t]?.income_statement?.cost_of_sales)}</td>)}</tr>
                  <tr className="hover:bg-slate-50 transition-colors bg-slate-50/30"><td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-700">매출총이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-slate-700">{formatCurrency(data[t]?.income_statement?.gross_profit)}</td>)}</tr>
                  <tr className="hover:bg-slate-50 transition-colors"><td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">판관비</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right text-slate-600">{formatCurrency(data[t]?.income_statement?.selling_admin_expenses)}</td>)}</tr>
                  <tr className="hover:bg-slate-50 transition-colors"><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">영업이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-slate-900">{formatCurrency(data[t]?.income_statement?.operating_profit)}</td>)}</tr>
                  <tr className="hover:bg-slate-50 transition-colors"><td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-800">당기순이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-slate-800">{formatCurrency(data[t]?.income_statement?.net_income)}</td>)}</tr>
                </tbody>
              </table>
            </TableCard>
          </div>
        );

      case 'balance':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
             <ChartCard title="자산 구성 추이">
                <Bar 
                  data={{
                    labels: timeLabels,
                    datasets: [
                      { label: '자본', data: timeLabels.map(t => data[t]?.balance_sheet?.total_equity || 0), backgroundColor: COLORS.primary },
                      { label: '부채', data: timeLabels.map(t => data[t]?.balance_sheet?.total_liabilities || 0), backgroundColor: COLORS.chart[1] }
                    ]
                  }} 
                  options={{ ...commonChartOptions, scales: { ...commonChartOptions.scales, x: { stacked: true }, y: { ...commonChartOptions.scales?.y, stacked: true } } }} 
                />
              </ChartCard>
              <TableCard title="재무상태표 상세">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50/50">
                    <tr><th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">항목</th>{timeLabels.map(t => <th key={t} className="px-6 py-4 text-right text-xs font-bold text-slate-900 uppercase">{t}</th>)}</tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-50">
                    <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">자산총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-slate-900">{formatCurrency(data[t]?.balance_sheet?.total_assets)}</td>)}</tr>
                    <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">부채총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-slate-900">{formatCurrency(data[t]?.balance_sheet?.total_liabilities)}</td>)}</tr>
                    <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">자본총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-slate-900">{formatCurrency(data[t]?.balance_sheet?.total_equity)}</td>)}</tr>
                  </tbody>
                </table>
              </TableCard>
          </div>
        );

      case 'cashflow':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <ChartCard title="현금흐름 추이">
              <Bar data={cashFlowData} options={commonChartOptions} />
            </ChartCard>
            <TableCard title="현금흐름 상세">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/50">
                  <tr><th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">항목</th>{timeLabels.map(t => <th key={t} className="px-6 py-4 text-right text-xs font-bold text-slate-900 uppercase">{t}</th>)}</tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">영업활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-green-600">{formatCurrency(data[t]?.cash_flow?.operating)}</td>)}</tr>
                  <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-500">투자활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-red-500">{formatCurrency(data[t]?.cash_flow?.investing)}</td>)}</tr>
                  <tr><td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-500">재무활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-blue-500">{formatCurrency(data[t]?.cash_flow?.financing)}</td>)}</tr>
                </tbody>
              </table>
            </TableCard>
          </div>
        );
      default: return null;
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-6 md:p-12 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto">
        <nav className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 relative overflow-hidden rounded-xl shadow-sm border border-slate-100 bg-white">
              <Image src="/refin-logo.png" alt="Logo" fill className="object-contain p-1" />
            </div>
            <span className="text-2xl font-black tracking-tight text-[#184EBC]">Refin.</span>
          </div>
          <div className="hidden md:flex items-center bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
            <div className="flex items-center px-4 gap-2 border-r border-slate-100"><span className="text-[10px] font-black text-slate-400 uppercase">Code</span><input type="text" value={stockCode} onChange={(e) => setStockCode(e.target.value)} className="w-20 outline-none text-sm font-bold text-[#184EBC]" /></div>
            <div className="flex items-center px-4 gap-2 mr-2"><span className="text-[10px] font-black text-slate-400 uppercase">Range</span><input type="number" value={startYear} onChange={(e) => setStartYear(e.target.value)} className="w-12 outline-none text-sm font-bold" /><span className="text-slate-300">-</span><input type="number" value={endYear} onChange={(e) => setEndYear(e.target.value)} className="w-12 outline-none text-sm font-bold" /></div>
            <button onClick={fetchData} disabled={loading} className="bg-[#184EBC] text-white p-2.5 rounded-xl hover:bg-[#123E96] transition-all disabled:opacity-50">{loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Search size={20} />}</button>
          </div>
        </nav>
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-8 text-sm font-bold flex items-center gap-2"><span>⚠️</span> {error}</div>}
        {data ? (
          <div>
            <div className="flex items-center mb-8 overflow-x-auto scrollbar-hide border-b border-slate-100">
              <button onClick={() => setActiveTab('summary')} className={tabClass('summary')}>Overview</button>
              <button onClick={() => setActiveTab('income')} className={tabClass('income')}>Income</button>
              <button onClick={() => setActiveTab('balance')} className={tabClass('balance')}>Balance</button>
              <button onClick={() => setActiveTab('cashflow')} className={tabClass('cashflow')}>Cash Flow</button>
            </div>
            {renderContent()}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[32px] border border-slate-100 shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-300"><Search size={32} /></div>
            <h2 className="text-xl font-bold text-slate-800">기업 분석을 시작하세요</h2>
            <p className="text-slate-400 text-sm mt-2 mb-8">종목코드와 기간을 입력하고 상세 리포트를 확인하세요.</p>
            <div className="flex gap-3">{['005930', '000660', '005380'].map(code => (<button key={code} onClick={() => {setStockCode(code); fetchData();}} className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 text-sm font-bold rounded-full transition-colors font-sans">{code === '005930' ? '삼성전자' : code === '000660' ? 'SK하이닉스' : '현대차'}</button>))}</div>
          </div>
        )}
      </div>
    </main>
  );
}
