'use client';

import React, { useState } from 'react';
import axios from 'axios';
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

// --- 유틸리티 함수 ---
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

// 차트 공통 옵션 (깔끔한 스타일)
const commonChartOptions: ChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
      align: 'end' as const,
      labels: {
        usePointStyle: true,
        pointStyle: 'circle',
        boxWidth: 8,
        padding: 20,
        font: { family: "'Inter', sans-serif", size: 12 }
      },
    },
    tooltip: {
      backgroundColor: 'rgba(17, 24, 39, 0.9)',
      padding: 12,
      cornerRadius: 4,
      titleFont: { family: "'Inter', sans-serif", size: 13, weight: 'bold' },
      bodyFont: { family: "'Inter', sans-serif", size: 12 },
    }
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { font: { family: "'Inter', sans-serif", size: 11 }, color: '#6b7280' }
    },
    y: {
      grid: { color: '#f3f4f6', borderDash: [4, 4] },
      ticks: { font: { family: "'Inter', sans-serif", size: 11 }, color: '#6b7280' },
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

  // 탭 스타일 (심플 & 프로페셔널)
  const tabClass = (tabName: string) =>
    `px-1 py-3 text-sm font-medium transition-colors border-b-2 mr-6 ${
      activeTab === tabName
        ? 'border-slate-900 text-slate-900'
        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
    }`;

  // --- 데이터셋 생성 ---
  const summaryGrowthData = {
    labels: timeLabels,
    datasets: [
      {
        label: '매출액증가율',
        data: timeLabels.map((t) => parseFloat(data[t]?.indicators?.['매출액증가율'] || 0)),
        borderColor: '#2563eb', // Blue-600
        backgroundColor: '#2563eb',
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.1,
      },
      {
        label: '영업이익증가율',
        data: timeLabels.map((t) => parseFloat(data[t]?.indicators?.['영업이익증가율'] || 0)),
        borderColor: '#dc2626', // Red-600
        backgroundColor: '#dc2626',
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.1,
      },
    ],
  };

  const cashFlowData = {
    labels: timeLabels,
    datasets: [
      { label: '영업활동', data: timeLabels.map((t) => data[t]?.cash_flow?.operating || 0), backgroundColor: '#10b981' }, // Green
      { label: '투자활동', data: timeLabels.map((t) => data[t]?.cash_flow?.investing || 0), backgroundColor: '#f59e0b' }, // Amber
      { label: '재무활동', data: timeLabels.map((t) => data[t]?.cash_flow?.financing || 0), backgroundColor: '#6366f1' }, // Indigo
    ],
  };

  const revenueCompositionData = (timeLabel: string) => {
    const d = data[timeLabel]?.income_statement || {};
    return {
      labels: ['매출원가', '판관비', '영업이익'],
      datasets: [{
        data: [d.cost_of_sales || 0, d.selling_admin_expenses || 0, d.operating_profit || 0],
        backgroundColor: ['#cbd5e1', '#fcd34d', '#34d399'], // Slate-300, Amber-300, Emerald-400
        borderWidth: 0,
      }]
    };
  };

  // --- 렌더링 헬퍼 ---
  const SectionHeader = ({ title }: { title: string }) => (
    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">{title}</h3>
  );

  const ChartCard = ({ title, children, className = '' }: { title: string, children: React.ReactNode, className?: string }) => (
    <div className={`bg-white p-6 rounded-lg border border-slate-200 shadow-sm ${className}`}>
      <SectionHeader title={title} />
      <div className="h-64 w-full relative">{children}</div>
    </div>
  );

  const TableCard = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden mt-6">
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
        <h3 className="text-base font-bold text-slate-800">{title}</h3>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );

  const renderContent = () => {
    if (!data) return null;

    switch (activeTab) {
      case 'summary':
        return (
          <div className="animate-fade-in space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ChartCard title="성장성 분석 (YoY)">
                <Line data={summaryGrowthData} options={commonChartOptions} />
              </ChartCard>
              <ChartCard title="수익성 분석 (이익률)">
                <Bar 
                  data={{
                    labels: timeLabels,
                    datasets: [
                      { label: 'ROE', data: timeLabels.map(t => parseFloat(data[t]?.indicators?.['자기자본이익률(ROE)'] || 0)), backgroundColor: '#0ea5e9' }, // Sky-500
                      { label: '영업이익률', data: timeLabels.map(t => parseFloat(data[t]?.indicators?.['매출액영업이익률'] || 0)), backgroundColor: '#8b5cf6' }  // Violet-500
                    ]
                  }} 
                  options={commonChartOptions} 
                />
              </ChartCard>
            </div>
          </div>
        );

      case 'income':
        return (
          <div className="animate-fade-in space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <ChartCard title="매출 추이" className="md:col-span-2">
                <Line 
                  data={{
                    labels: timeLabels,
                    datasets: [
                      { label: '매출액', data: timeLabels.map(t => data[t]?.income_statement?.revenue || 0), borderColor: '#0f172a', tension: 0.1, borderWidth: 2 },
                      { label: '영업이익', data: timeLabels.map(t => data[t]?.income_statement?.operating_profit || 0), borderColor: '#10b981', tension: 0.1, borderWidth: 2 }
                    ]
                  }} 
                  options={commonChartOptions} 
                />
              </ChartCard>
              <ChartCard title={`매출 구성 (${latestKey})`}>
                <div className="flex items-center justify-center h-full">
                  <div className="w-48">
                    <Doughnut 
                      data={revenueCompositionData(latestKey)} 
                      options={{ ...commonChartOptions, plugins: { ...commonChartOptions.plugins, legend: { position: 'bottom' } } }} 
                    />
                  </div>
                </div>
              </ChartCard>
            </div>
            
            <TableCard title="손익계산서 상세 (단위: 원)">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 font-semibold">항목</th>
                    {timeLabels.map(t => <th key={t} className="px-6 py-3 text-right font-semibold whitespace-nowrap">{t}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="px-6 py-3 font-bold text-slate-900">매출액</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.revenue)}</td>)}</tr>
                  <tr><td className="px-6 py-3 text-slate-600">매출원가</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.cost_of_sales)}</td>)}</tr>
                  <tr><td className="px-6 py-3 font-medium text-slate-700 bg-slate-50/30">매출총이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-medium text-slate-700 bg-slate-50/30 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.gross_profit)}</td>)}</tr>
                  <tr><td className="px-6 py-3 text-slate-600">판관비</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.selling_admin_expenses)}</td>)}</tr>
                  <tr><td className="px-6 py-3 font-bold text-slate-900">영업이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.operating_profit)}</td>)}</tr>
                  <tr><td className="px-6 py-3 font-medium text-slate-800">당기순이익</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-medium text-slate-800 whitespace-nowrap">{formatCurrency(data[t]?.income_statement?.net_income)}</td>)}</tr>
                </tbody>
              </table>
            </TableCard>
          </div>
        );

      case 'balance':
        return (
          <div className="animate-fade-in space-y-6">
             <ChartCard title="재무 상태 구성">
                <Bar 
                  data={{
                    labels: timeLabels,
                    datasets: [
                      { label: '자산', data: timeLabels.map(t => data[t]?.balance_sheet?.total_assets || 0), backgroundColor: '#334155' },
                      { label: '부채', data: timeLabels.map(t => data[t]?.balance_sheet?.total_liabilities || 0), backgroundColor: '#94a3b8' },
                      { label: '자본', data: timeLabels.map(t => data[t]?.balance_sheet?.total_equity || 0), backgroundColor: '#cbd5e1' }
                    ]
                  }} 
                  options={commonChartOptions} 
                />
              </ChartCard>

             <TableCard title="재무상태표 상세 (단위: 원)">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr><th className="px-6 py-3 font-semibold">항목</th>{timeLabels.map(t => <th key={t} className="px-6 py-3 text-right font-semibold whitespace-nowrap">{t}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/50"><td className="px-6 py-3 font-bold text-slate-900">자산총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.total_assets)}</td>)}</tr>
                    <tr><td className="px-6 py-3 pl-10 text-slate-600">유동자산</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.current_assets)}</td>)}</tr>
                    <tr><td className="px-6 py-3 pl-10 text-slate-600">비유동자산</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.non_current_assets)}</td>)}</tr>
                    <tr className="bg-slate-50/50"><td className="px-6 py-3 font-bold text-slate-900">부채총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.total_liabilities)}</td>)}</tr>
                    <tr><td className="px-6 py-3 pl-10 text-slate-600">유동부채</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.current_liabilities)}</td>)}</tr>
                    <tr><td className="px-6 py-3 pl-10 text-slate-600">비유동부채</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right text-slate-600 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.non_current_liabilities)}</td>)}</tr>
                    <tr className="bg-slate-50/50"><td className="px-6 py-3 font-bold text-slate-900">자본총계</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{formatCurrency(data[t]?.balance_sheet?.total_equity)}</td>)}</tr>
                  </tbody>
                </table>
              </TableCard>
          </div>
        );

      case 'cashflow':
        return (
          <div className="animate-fade-in space-y-6">
            <ChartCard title="현금흐름 추이">
              <Bar data={cashFlowData} options={commonChartOptions} />
            </ChartCard>
             <TableCard title="현금흐름표 상세 (단위: 원)">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr><th className="px-6 py-3 font-semibold">항목</th>{timeLabels.map(t => <th key={t} className="px-6 py-3 text-right font-semibold whitespace-nowrap">{t}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr><td className="px-6 py-3 font-bold text-slate-800">영업활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-800 whitespace-nowrap">{formatCurrency(data[t]?.cash_flow?.operating)}</td>)}</tr>
                    <tr><td className="px-6 py-3 font-bold text-slate-800">투자활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-800 whitespace-nowrap">{formatCurrency(data[t]?.cash_flow?.investing)}</td>)}</tr>
                    <tr><td className="px-6 py-3 font-bold text-slate-800">재무활동</td>{timeLabels.map(t => <td key={t} className="px-6 py-3 text-right font-bold text-slate-800 whitespace-nowrap">{formatCurrency(data[t]?.cash_flow?.financing)}</td>)}</tr>
                  </tbody>
                </table>
              </TableCard>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-8 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Refin.</h1>
            <p className="text-slate-500 mt-1">Professional Financial Analysis Dashboard</p>
          </div>
          
          {/* Search Bar */}
          <div className="bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2">
            <div className="flex items-center px-3 bg-slate-50 rounded-md h-10 border border-slate-100">
              <span className="text-xs font-bold text-slate-500 mr-2">CODE</span>
              <input type="text" value={stockCode} onChange={(e) => setStockCode(e.target.value)} className="bg-transparent w-20 outline-none text-sm font-bold text-slate-900 placeholder-slate-400" placeholder="005930" />
            </div>
            <div className="flex items-center px-3 bg-slate-50 rounded-md h-10 border border-slate-100">
              <span className="text-xs font-bold text-slate-500 mr-2">YEAR</span>
              <input type="number" value={startYear} onChange={(e) => setStartYear(e.target.value)} className="bg-transparent w-16 outline-none text-sm font-bold text-slate-900" />
              <span className="text-slate-400 mx-1">-</span>
              <input type="number" value={endYear} onChange={(e) => setEndYear(e.target.value)} className="bg-transparent w-16 outline-none text-sm font-bold text-slate-900" />
            </div>
            <button onClick={fetchData} disabled={loading} className="bg-slate-900 text-white h-10 px-4 rounded-md font-bold text-sm hover:bg-slate-800 transition-colors flex items-center gap-2 disabled:opacity-50">
              {loading ? 'Processing...' : <Search size={16} />}
            </button>
          </div>
        </header>

        {error && <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-lg mb-6 text-sm">⚠️ {error}</div>}

        {data && (
          <div>
            {/* Tabs */}
            <div className="flex border-b border-slate-200 mb-6 overflow-x-auto">
              <button onClick={() => setActiveTab('summary')} className={tabClass('summary')}>Overview</button>
              <button onClick={() => setActiveTab('income')} className={tabClass('income')}>Income Statement</button>
              <button onClick={() => setActiveTab('balance')} className={tabClass('balance')}>Balance Sheet</button>
              <button onClick={() => setActiveTab('cashflow')} className={tabClass('cashflow')}>Cash Flow</button>
            </div>
            {/* Content */}
            {renderContent()}
          </div>
        )}

        {!data && !loading && !error && (
          <div className="flex flex-col items-center justify-center py-40 bg-white rounded-xl border border-dashed border-slate-300">
            <div className="bg-slate-50 p-4 rounded-full mb-4"><Search className="text-slate-400" size={32}/></div>
            <h3 className="text-lg font-bold text-slate-700">No Data to Display</h3>
            <p className="text-slate-500 text-sm mt-1">Enter a stock code (e.g., 005930) to start analysis.</p>
          </div>
        )}
      </div>
    </main>
  );
}
