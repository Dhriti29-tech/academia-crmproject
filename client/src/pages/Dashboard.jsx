import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { 
  Building2, 
  TrendingUp, 
  Calendar, 
  Target, 
  Zap, 
  ArrowUpRight, 
  Sparkles,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';

import { getLeadsStats, getLeads, updateLeadStatus } from '../api/leads';
import { createTask } from '../api/tasks';
import { useAuthStore } from '../store/authStore';

// Droppable Column Component
function KanbanColumn({ id, title, count, color, children }) {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  return (
    <div 
      ref={setNodeRef} 
      className={`flex flex-col w-72 min-w-[280px] bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border transition-all duration-200 ${
        isOver 
          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 shadow-md ring-2 ring-blue-500/20' 
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${color} animate-pulse`}></span>
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm tracking-tight">{title}</h3>
        </div>
        <span className="px-2.5 py-0.5 text-xs font-semibold text-slate-650 bg-slate-200/80 dark:bg-slate-800 dark:text-slate-400 rounded-full">
          {count}
        </span>
      </div>
      <div className="flex flex-col gap-3 flex-1 overflow-y-auto max-h-[500px] pr-1 scrollbar-thin">
        {children}
      </div>
    </div>
  );
}

// Draggable Card Component
function KanbanCard({ lead }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 50,
  } : undefined;

  // AI score badge class
  const getScoreClass = (score) => {
    if (score < 40) return 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/30';
    if (score <= 70) return 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-450 dark:border-amber-900/30';
    return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-450 dark:border-emerald-900/30';
  };

  // Priority color
  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'High': return 'bg-red-500/10 text-red-600 dark:text-red-400';
      case 'Medium': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      default: return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing text-left space-y-3 ${
        isDragging ? 'opacity-40 border-dashed border-blue-400 shadow-lg' : ''
      }`}
    >
      <div>
        <Link
          to={`/leads/${lead.id}`}
          onPointerDown={(e) => e.stopPropagation()}
          className="font-bold text-slate-850 dark:text-white text-sm tracking-tight hover:text-blue-600 dark:hover:text-blue-400 transition-colors block truncate"
        >
          {lead.name}
        </Link>
        <p className="text-[11px] text-slate-400 truncate mt-0.5">{lead.location}</p>
      </div>

      <div className="flex justify-between items-center text-xs">
        <span className="text-slate-500 font-medium truncate max-w-[120px]">{lead.contactPerson}</span>
        <span className="text-slate-405 font-medium">{lead.studentStrength.toLocaleString()} students</span>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-900">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getScoreClass(lead.aiScore)}`}>
          AI Score: {lead.aiScore}
        </span>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getPriorityClass(lead.priority)}`}>
          {lead.priority}
        </span>
      </div>
    </div>
  );
}

// KPI Card Skeleton
const KpiSkeleton = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between animate-pulse">
    <div className="space-y-3">
      <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div>
      <div className="h-8 w-20 bg-slate-350 dark:bg-slate-700 rounded"></div>
    </div>
    <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
  </div>
);

// Kanban Column Skeleton
const KanbanSkeleton = () => (
  <div className="flex gap-4 overflow-x-auto pb-4 select-none">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="flex flex-col w-72 min-w-[280px] bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 animate-pulse space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div>
          <div className="h-5 w-8 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
        </div>
        {[1, 2].map((j) => (
          <div key={j} className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-900 space-y-3">
            <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded"></div>
            <div className="h-3 w-40 bg-slate-100 dark:bg-slate-900 rounded"></div>
            <div className="h-4 w-16 bg-slate-100 dark:bg-slate-900 rounded-full"></div>
          </div>
        ))}
      </div>
    ))}
  </div>
);

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Queries
  const { data: statsData, isLoading: isStatsLoading } = useQuery({
    queryKey: ['leadsStats'],
    queryFn: getLeadsStats,
  });

  const { data: leadsData, isLoading: isLeadsLoading } = useQuery({
    queryKey: ['leads'],
    queryFn: () => getLeads({ limit: 100 }),
  });

  // Status Update Mutation (Optimistic Updates)
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateLeadStatus(id, status),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['leads'] });
      const previousLeads = queryClient.getQueryData(['leads']);

      queryClient.setQueryData(['leads'], (old) => {
        if (!old || !old.data || !old.data.leads) return old;
        return {
          ...old,
          data: {
            ...old.data,
            leads: old.data.leads.map((lead) =>
              lead.id === id ? { ...lead, status } : lead
            ),
          },
        };
      });

      return { previousLeads };
    },
    onError: (err, variables, context) => {
      if (context?.previousLeads) {
        queryClient.setQueryData(['leads'], context.previousLeads);
      }
      toast.error('Failed to update lead status');
    },
    onSuccess: () => {
      toast.success('Lead status updated successfully');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['leadsStats'] });
    },
  });

  // Task Creation Mutation for AI follow-up
  const createTaskMutation = useMutation({
    mutationFn: (taskData) => createTask(taskData),
    onSuccess: (_, variables) => {
      toast.success('AI recommended follow-up task created! View it on the Lead Detail page.');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      // Also invalidate the specific lead so tasks refresh on detail page
      if (variables?.institutionId) {
        queryClient.invalidateQueries({ queryKey: ['lead', variables.institutionId] });
      }
    },
    onError: (error) => {
      console.error(error);
      toast.error('Failed to create follow-up task');
    }
  });

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const leadId = active.id;
    const newStatus = over.id;

    // Get current lead
    const leads = leadsData?.data?.leads || [];
    const lead = leads.find((l) => l.id === leadId);

    if (lead && lead.status !== newStatus) {
      updateStatusMutation.mutate({ id: leadId, status: newStatus });
    }
  };

  const handleGenerateFollowUp = (lead) => {
    const taskData = {
      title: `AI Rec: Follow up with ${lead.contactPerson}`,
      description: `AI recommended action: ${lead.nextBestAction || 'Introduce training program.'}\n\nOutreach Template:\n${lead.outreachEmail || ''}`,
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      institutionId: lead._id || lead.id,
      assignedTo: lead.assignedTo?._id || lead.assignedTo || user?._id || user?.id
    };

    createTaskMutation.mutate(taskData);
  };

  // Process data for charts & lists
  const leads = leadsData?.data?.leads || [];
  
  // 6 Columns definition
  const columnsList = [
    { id: 'New Lead', title: 'New Lead', color: 'bg-blue-500' },
    { id: 'Contacted', title: 'Contacted', color: 'bg-purple-500' },
    { id: 'Meeting Scheduled', title: 'Meeting Scheduled', color: 'bg-amber-500' },
    { id: 'Proposal Sent', title: 'Proposal Sent', color: 'bg-indigo-500' },
    { id: 'Negotiation', title: 'Negotiation', color: 'bg-rose-500' },
    { id: 'Closed', title: 'Closed', color: 'bg-emerald-500' },
  ];

  // Group leads by column
  const groupedLeads = columnsList.reduce((acc, col) => {
    acc[col.id] = leads.filter((lead) => lead.status === col.id);
    return acc;
  }, {});

  // Compute leads created this month vs last month for trend
  const getMonthTrend = () => {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();

    const thisMonth = leads.filter(l => new Date(l.createdAt).getTime() >= thisMonthStart).length;
    const lastMonth = leads.filter(l => {
      const t = new Date(l.createdAt).getTime();
      return t >= lastMonthStart && t < thisMonthStart;
    }).length;

    if (lastMonth === 0) return thisMonth > 0 ? '+100% vs last month' : 'No data yet';
    const pct = (((thisMonth - lastMonth) / lastMonth) * 100).toFixed(1);
    return `${pct > 0 ? '+' : ''}${pct}% vs last month`;
  };

  const monthTrend = leads.length > 0 ? getMonthTrend() : 'No data yet';

  // AI Insights filtering: score > 70 AND no task due in next 3 days
  const aiAlertLeads = leads.filter((lead) => {
    if (lead.aiScore <= 70) return false;
    
    // Check if any incomplete task is due within the next 3 days
    const hasTaskIn3Days = lead.tasks?.some((task) => {
      if (task.completed) return false;
      const dueDate = new Date(task.dueDate).getTime();
      const now = Date.now();
      const threeDaysFromNow = now + 3 * 24 * 60 * 60 * 1000;
      return dueDate >= now && dueDate <= threeDaysFromNow;
    });

    return !hasTaskIn3Days;
  });

  // Recharts: Bar chart data (leads by status)
  const barChartData = columnsList.map((col) => ({
    name: col.title,
    count: groupedLeads[col.id]?.length || 0,
  }));

  // Recharts: Line chart data (leads created per week for last 8 weeks)
  const getLineChartData = () => {
    const data = [];
    const now = Date.now();
    for (let i = 7; i >= 0; i--) {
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

  const lineChartData = getLineChartData();

  // Stats KPIs Mapping
  const stats = [
    {
      title: "Total Institutions",
      value: statsData?.data?.totalLeads ?? 0,
      icon: Building2,
      colorClass: "text-blue-600 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400",
      trendText: monthTrend,
      trendColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400"
    },
    {
      title: "Active Pipeline",
      value: statsData?.data?.activeLeads ?? 0,
      icon: TrendingUp,
      colorClass: "text-purple-600 bg-purple-50 dark:bg-purple-950/30 dark:text-purple-400",
      trendText: `${groupedLeads['Negotiation']?.length || 0} in negotiation`,
      trendColor: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400"
    },
    {
      title: "Meetings This Week",
      value: statsData?.data?.meetingsThisWeek ?? 0,
      icon: Calendar,
      colorClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400",
      trendText: "Scheduled calls",
      trendColor: "text-blue-600 bg-blue-50 dark:bg-blue-950/20 dark:text-blue-400"
    },
    {
      title: "Conversion Rate",
      value: `${statsData?.data?.conversionRate ?? 0}%`,
      icon: Target,
      colorClass: "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400",
      trendText: `${groupedLeads['Closed']?.length || 0} closed-won`,
      trendColor: "text-amber-600 bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400"
    }
  ];

  return (
    <div className="space-y-8 font-sans">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>Sales Dashboard</span>
            <Sparkles className="h-6 w-6 text-indigo-500 animate-pulse" />
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Track lead pipelines, monitor AI insights, and manage B2B college outreaches.
          </p>
        </div>
      </div>

      {/* Top Row: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {isStatsLoading
          ? [1, 2, 3, 4].map((i) => <KpiSkeleton key={i} />)
          : stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div 
                  key={idx} 
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between text-left"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{stat.title}</p>
                    <h3 className="text-3xl font-extrabold text-slate-850 dark:text-white tracking-tight">
                      {stat.value}
                    </h3>
                    <div className="pt-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${stat.trendColor}`}>
                        {stat.trendText}
                      </span>
                    </div>
                  </div>
                  <div className={`p-3.5 rounded-xl shadow-sm ${stat.colorClass}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                </div>
              );
            })}
      </div>

      {/* Middle Section: Kanban Board + AI Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Kanban Board (65% width) */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex justify-between items-center text-left">
            <div>
              <h2 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Leads Pipeline Board</h2>
              <p className="text-xs text-slate-400 mt-0.5">Drag and drop institutions to update their funnel stage.</p>
            </div>
          </div>

          {isLeadsLoading ? (
            <KanbanSkeleton />
          ) : (
            <DndContext onDragEnd={handleDragEnd}>
              <div className="flex gap-4 overflow-x-auto pb-4 select-none scrollbar-thin">
                {columnsList.map((col) => (
                  <KanbanColumn
                    key={col.id}
                    id={col.id}
                    title={col.title}
                    count={groupedLeads[col.id]?.length || 0}
                    color={col.color}
                  >
                    {groupedLeads[col.id]?.map((lead) => (
                      <KanbanCard key={lead.id} lead={lead} />
                    ))}
                  </KanbanColumn>
                ))}
              </div>
            </DndContext>
          )}
        </div>

        {/* AI Alerts Sidebar (35% width) */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between max-h-[580px]">
          <div>
            <div className="flex items-center gap-2 mb-4 text-left border-b border-slate-800 pb-3">
              <Zap className="h-5 w-5 text-amber-400 fill-amber-400 animate-pulse" />
              <h3 className="font-bold text-base tracking-tight">AI Insights & Alerts</h3>
            </div>

            <div className="space-y-4 overflow-y-auto max-h-[400px] pr-1 scrollbar-thin text-left">
              {isLeadsLoading ? (
                [1, 2].map((i) => (
                  <div key={i} className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 animate-pulse space-y-3">
                    <div className="h-4 w-32 bg-slate-800 rounded"></div>
                    <div className="h-3 w-44 bg-slate-800 rounded"></div>
                  </div>
                ))
              ) : aiAlertLeads.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <Sparkles className="h-8 w-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-xs">All high-priority leads have active tasks scheduled.</p>
                </div>
              ) : (
                aiAlertLeads.map((lead) => (
                  <div 
                    key={lead.id} 
                    className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 hover:border-slate-700/80 transition-all flex flex-col justify-between gap-3 shadow-inner"
                  >
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <Link 
                          to={`/leads/${lead.id}`}
                          className="font-bold text-sm text-white hover:text-blue-400 transition-colors truncate"
                        >
                          {lead.name}
                        </Link>
                        <span className="shrink-0 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[10px] font-extrabold">
                          Score {lead.aiScore}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 italic font-medium leading-relaxed">
                        "{lead.nextBestAction || 'No recommendation available.'}"
                      </p>
                    </div>

                    <button
                      onClick={() => handleGenerateFollowUp(lead)}
                      disabled={createTaskMutation.isPending}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] disabled:opacity-50 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-655/10 cursor-pointer"
                    >
                      {createTaskMutation.isPending && createTaskMutation.variables?.institutionId === lead.id ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                          <span>Auto-generate follow-up</span>
                        </>
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-850 mt-4 text-left">
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>AI Lead Analyzer</span>
              <span className="font-semibold text-emerald-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block animate-ping"></span>
                Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
        {/* Bar Chart: leads by status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Leads by Status</h3>
            <p className="text-xs text-slate-400 mt-0.5">Quantity of college opportunities in each pipeline stage</p>
          </div>
          <div className="h-80 w-full">
            {isLeadsLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-slate-300 animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} 
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Line Chart: leads created per week */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-850 dark:text-white tracking-tight">Weekly Lead Velocity</h3>
            <p className="text-xs text-slate-400 mt-0.5">Leads created weekly over the last 8 weeks</p>
          </div>
          <div className="h-80 w-full">
            {isLeadsLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-slate-300 animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
