import React from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useQuery } from '@tanstack/react-query';
import { 
  TrendingUp, 
  Download, 
  Award, 
  PieChart as PieIcon,
  Building2,
  Target,
  Zap,
  BarChart3,
  Loader2,
  FileSpreadsheet
} from 'lucide-react';
import { 
  FunnelChart, 
  Funnel, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  BarChart, 
  Bar 
} from 'recharts';

import { getLeads, getLeadsStats } from '../api/leads';

export default function Reports() {
  // Query full dataset (large limit to fetch all)
  const { data: leadsData, isLoading: isLeadsLoading } = useQuery({
    queryKey: ['leads', 'full'],
    queryFn: () => getLeads({ limit: 100000 }),
  });

  // Query general statistics
  const { data: statsData, isLoading: isStatsLoading } = useQuery({
    queryKey: ['leadsStats'],
    queryFn: getLeadsStats,
  });

  const leads = leadsData?.data?.leads || [];
  const stats = statsData?.data || {};

  // --- STATS CALCULATIONS ---
  // Total leads ever created
  const totalLeads = leads.length;

  // Closed (won) deals
  const closedDeals = leads.filter(l => l.status === 'Closed').length;

  // Average AI score
  const avgAiScore = totalLeads > 0 
    ? Math.round(leads.reduce((sum, l) => sum + (l.aiScore || 0), 0) / totalLeads) 
    : 0;

  // Average days to close
  const getAvgDaysToClose = () => {
    const closedLeads = leads.filter(l => l.status === 'Closed');
    if (closedLeads.length === 0) return '0.0';
    
    const totalDays = closedLeads.reduce((sum, l) => {
      const created = new Date(l.createdAt).getTime();
      const updated = new Date(l.updatedAt).getTime();
      const days = (updated - created) / (1000 * 60 * 60 * 24);
      return sum + days;
    }, 0);

    return (totalDays / closedLeads.length).toFixed(1);
  };

  const avgDaysToClose = getAvgDaysToClose();

  // --- DATA PROCESSING FOR CHARTS ---
  const stages = ['New Lead', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Closed'];
  
  // Pipeline Funnel Chart Data
  const funnelColors = ['#3b82f6', '#8b5cf6', '#d946ef', '#ec4899', '#f97316', '#10b981'];
  const funnelData = stages.map((stage, idx) => {
    const count = leads.filter(l => l.status === stage).length;
    return {
      value: count,
      name: stage,
      fill: funnelColors[idx]
    };
  });

  // Leads by Institution Type (Donut PieChart)
  const instTypes = ['Tier1', 'Tier2', 'Engineering', 'Management', 'Medical', 'Arts'];
  const pieColors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
  const pieData = instTypes.map((type) => {
    const count = leads.filter(l => l.institutionType === type).length;
    return { name: type, value: count };
  });

  // Lead Creation Trend (last 12 weeks)
  const getCreationTrendData = () => {
    const data = [];
    const now = Date.now();
    for (let i = 11; i >= 0; i--) {
      const weekStart = now - (i + 1) * 7 * 24 * 60 * 60 * 1000;
      const weekEnd = now - i * 7 * 24 * 60 * 60 * 1000;

      const dateLabel = new Date(weekStart);
      const label = `${dateLabel.getMonth() + 1}/${dateLabel.getDate()}`;

      const count = leads.filter((lead) => {
        const created = new Date(lead.createdAt).getTime();
        return created >= weekStart && created < weekEnd;
      }).length;

      data.push({ name: label, count });
    }
    return data;
  };

  const areaChartData = getCreationTrendData();

  // Priority Distribution by Status (Grouped BarChart)
  const priorityBarData = stages.map((stage) => {
    const stageLeads = leads.filter(l => l.status === stage);
    return {
      name: stage,
      High: stageLeads.filter(l => l.priority === 'High').length,
      Medium: stageLeads.filter(l => l.priority === 'Medium').length,
      Low: stageLeads.filter(l => l.priority === 'Low').length,
    };
  });

  // Top Performing Institutions (aiScore > 70, sorted desc)
  const topPerformingLeads = leads
    .filter(l => l.aiScore > 70)
    .sort((a, b) => b.aiScore - a.aiScore);

  // CSV Export Action
  const handleExportCSV = () => {
    const headers = ['Name', 'Type', 'Student Strength', 'AI Score', 'Status', 'Assigned To'];
    const rows = topPerformingLeads.map(lead => [
      `"${lead.name.replace(/"/g, '""')}"`,
      lead.institutionType,
      lead.studentStrength,
      lead.aiScore,
      lead.status,
      `"${(lead.assignedUser?.name || 'Unassigned').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "top_performing_institutions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV report downloaded successfully!');
  };

  if (isLeadsLoading || isStatsLoading) {
    return (
      <div className="space-y-8 animate-pulse text-left">
        {/* Header */}
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-205 dark:bg-slate-800 rounded-lg"></div>
          <div className="h-4 w-96 bg-slate-205 dark:bg-slate-850 rounded"></div>
        </div>

        {/* ROW 1: Skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between">
              <div className="space-y-2.5">
                <div className="h-3 w-28 bg-slate-205 dark:bg-slate-850 rounded"></div>
                <div className="h-8 w-20 bg-slate-205 dark:bg-slate-800 rounded-lg"></div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
            </div>
          ))}
        </div>

        {/* ROW 2 & 3: Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="space-y-2">
                <div className="h-5 w-44 bg-slate-205 dark:bg-slate-800 rounded"></div>
                <div className="h-3 w-56 bg-slate-205 dark:bg-slate-850 rounded"></div>
              </div>
              <div className="h-64 bg-slate-100 dark:bg-slate-950 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Row 1 KPI summaries
  const summaries = [
    {
      title: "Total Leads Created",
      value: totalLeads,
      icon: Building2,
      colorClass: "text-blue-600 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400"
    },
    {
      title: "Closed (Won) Deals",
      value: closedDeals,
      icon: Target,
      colorClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-450"
    },
    {
      title: "Average AI Score",
      value: `${avgAiScore}/100`,
      icon: Zap,
      colorClass: "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400"
    },
    {
      title: "Avg Days to Close",
      value: `${avgDaysToClose} Days`,
      icon: TrendingUp,
      colorClass: "text-purple-600 bg-purple-50 dark:bg-purple-950/30 dark:text-purple-400"
    }
  ];

  return (
    <div className="space-y-8 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Deep dive data analysis regarding institution velocity, priority distribution, and funnel stats.
          </p>
        </div>
      </div>

      {/* ROW 1: Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {summaries.map((sum, idx) => {
          const Icon = sum.icon;
          return (
            <div 
              key={idx} 
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between text-left"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{sum.title}</p>
                <h3 className="text-3xl font-extrabold text-slate-850 dark:text-white tracking-tight">
                  {sum.value}
                </h3>
              </div>
              <div className={`p-3.5 rounded-xl shadow-sm ${sum.colorClass}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* ROW 2: Pipeline Funnel + Institution Type Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
        {/* Pipeline Funnel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Conversion Pipeline Funnel</h3>
            <p className="text-xs text-slate-400 mt-0.5">Opportunity counts distributed down the sales funnel</p>
          </div>
          <div className="h-80 w-full flex items-center justify-center">
            <ResponsiveContainer width="95%" height="90%">
              <FunnelChart>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Funnel
                  dataKey="value"
                  data={funnelData}
                  isAnimationActive
                  labelKey="name"
                >
                  {/* Visual labels overlay */}
                  <Cell fill="#3b82f6" />
                  <Cell fill="#8b5cf6" />
                  <Cell fill="#d946ef" />
                  <Cell fill="#ec4899" />
                  <Cell fill="#f97316" />
                  <Cell fill="#10b981" />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Institution Type Pie (Donut) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Leads by Institution Type</h3>
            <p className="text-xs text-slate-400 mt-0.5">Opportunities segmented by college categories</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" />
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROW 3: Lead Creation Trend + Priority Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
        {/* Creation Velocity */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Lead Creation Velocity</h3>
            <p className="text-xs text-slate-400 mt-0.5">Leads created weekly over the last 12 weeks</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAreaLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorAreaLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Priority Distribution by Status</h3>
            <p className="text-xs text-slate-400 mt-0.5">High, Medium, and Low segmented opportunity totals per column</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="High" fill="#ef4444" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Medium" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Low" fill="#94a3b8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROW 4: Table Top Performing Institutions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden text-left">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-indigo-650" />
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Top Performing Institutions</h3>
          </div>
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 font-semibold rounded-lg shadow-sm text-xs cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            <span>Export to CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-450">
                <th className="px-6 py-4">Institution Name</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4 text-center">Student Strength</th>
                <th className="px-6 py-4 text-center">AI score</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Assigned To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {topPerformingLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No institutions scored above 70 yet.
                  </td>
                </tr>
              ) : (
                topPerformingLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-950 dark:text-white">
                      <Link to={`/leads/${lead.id}`} className="hover:text-blue-600 transition-colors">
                        {lead.name}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-slate-550 dark:text-slate-400 font-medium">
                      {lead.institutionType}
                    </td>
                    <td className="px-6 py-4 text-center text-slate-600 dark:text-slate-350 font-semibold">
                      {lead.studentStrength?.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-center font-bold text-emerald-600 dark:text-emerald-450">
                      {lead.aiScore}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-850 dark:text-slate-300">
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-350 font-semibold">
                      {lead.assignedUser?.name || 'Unassigned'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
