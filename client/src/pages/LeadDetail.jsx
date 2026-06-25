import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  BookOpen, 
  Calendar, 
  User, 
  Zap,
  Copy,
  Send,
  Loader2,
  Clock,
  CheckSquare,
  Square,
  AlertCircle,
  FileText,
  UserCheck,
  Plus
} from 'lucide-react';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

import { getLeadById, updateLead, regenerateLeadAI } from '../api/leads';
import { createTask, updateTask } from '../api/tasks';
import { logInteraction } from '../api/interactions';
import { getUsers } from '../api/auth';
import { useAuthStore } from '../store/authStore';

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();

  // Inline forms visibility states
  const [showInteractionForm, setShowInteractionForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);

  // Form local states - Log Interaction
  const [interactionType, setInteractionType] = useState('call');
  const [interactionNotes, setInteractionNotes] = useState('');
  const [interactionDate, setInteractionDate] = useState(new Date().toISOString().split('T')[0]);

  // Form local states - Add Task
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  // Fetch lead data
  const { data: leadData, isLoading: isLeadLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn: () => getLeadById(id),
  });

  // Fetch users (for assignee dropdowns)
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
  });

  const lead = leadData?.data;
  const users = usersData?.data || [];

  // Mutations
  const updateLeadMutation = useMutation({
    mutationFn: (data) => updateLead(id, data),
    onSuccess: (res) => {
      toast.success(res.message || 'Lead updated successfully');
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to update lead');
    }
  });

  const regenerateAIMutation = useMutation({
    mutationFn: () => regenerateLeadAI(id),
    onSuccess: (res) => {
      toast.success('AI insights regenerated!');
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to regenerate AI insights');
    }
  });

  const logInteractionMutation = useMutation({
    mutationFn: (data) => logInteraction(data),
    onSuccess: () => {
      toast.success('Interaction logged successfully');
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      setShowInteractionForm(false);
      setInteractionNotes('');
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to log interaction');
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: (data) => createTask(data),
    onSuccess: () => {
      toast.success('Task created successfully');
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      setShowTaskForm(false);
      setTaskTitle('');
      setTaskDueDate('');
      setTaskAssignee('');
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to create task');
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, completed }) => updateTask(taskId, { completed }),
    onSuccess: () => {
      toast.success('Task status updated');
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to update task status');
    }
  });

  // Handlers
  const handleStatusChange = (e) => {
    updateLeadMutation.mutate({ status: e.target.value });
  };

  const handleAssigneeChange = (e) => {
    updateLeadMutation.mutate({ assignedTo: e.target.value || null });
  };

  const handleLogInteractionSubmit = (e) => {
    e.preventDefault();
    if (!interactionNotes.trim()) {
      toast.error('Please enter interaction notes');
      return;
    }
    logInteractionMutation.mutate({
      type: interactionType,
      notes: interactionNotes,
      date: new Date(interactionDate).toISOString(),
      institutionId: id
    });
  };

  const handleAddTaskSubmit = (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDueDate || !taskAssignee) {
      toast.error('Please fill in all task fields');
      return;
    }
    createTaskMutation.mutate({
      title: taskTitle,
      dueDate: new Date(taskDueDate).toISOString(),
      institutionId: id,
      assignedTo: taskAssignee
    });
  };

  const handleCopyEmail = () => {
    if (lead?.outreachEmail) {
      navigator.clipboard.writeText(lead.outreachEmail);
      toast.success('Email copied to clipboard!');
    }
  };

  const handleSendEmail = () => {
    if (lead) {
      const subject = encodeURIComponent(`Partnership Proposal: Technical Training Programs`);
      const body = encodeURIComponent(lead.outreachEmail || '');
      window.location.href = `mailto:${lead.email}?subject=${subject}&body=${body}`;
    }
  };

  if (isLeadLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-500">Loading intelligence hub...</p>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-bold text-slate-800">Institution not found</h2>
        <button onClick={() => navigate('/leads')} className="mt-4 text-blue-600 hover:underline">
          Back to list
        </button>
      </div>
    );
  }

  // Circular score color
  const getScoreColor = (score) => {
    if (score < 40) return '#ef4444'; // Red
    if (score <= 70) return '#f59e0b'; // Amber
    return '#10b981'; // Green
  };

  // Check if a task is overdue (dueDate passed and not completed)
  const isTaskOverdue = (task) => {
    if (task.completed) return false;
    return new Date(task.dueDate).getTime() < Date.now();
  };

  // Get user name helper for assignee fields
  const getUserName = (userId) => {
    if (!userId) return 'Unassigned';
    const id = userId?._id || userId;
    const matchedUser = users.find((u) => (u._id || u.id)?.toString() === id?.toString());
    return matchedUser ? matchedUser.name : 'Unknown Agent';
  };

  const statuses = ['New Lead', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Closed'];

  return (
    <div className="space-y-6 font-sans">
      {/* Header Row */}
      <div className="flex justify-between items-center text-left">
        <button 
          onClick={() => navigate('/leads')}
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-850 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4.5 w-4.5" /> 
          <span>Back to Institutions</span>
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: CRM details, Timelines, Tasks (2/3 width on desktop) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Institution Info Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm text-left space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {lead.name}
                </h1>
                <p className="text-sm font-medium text-slate-400 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{lead.location}</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full inline-block"></span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
                    {lead.institutionType}
                  </span>
                </p>
              </div>

              {/* Status Select dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status:</span>
                <select
                  value={lead.status}
                  onChange={handleStatusChange}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Field Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Primary Contact</span>
                <p className="font-semibold text-slate-800 dark:text-slate-205">{lead.contactPerson}</p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Contact Channels</span>
                <div className="flex flex-col gap-1 text-xs">
                  <a href={`mailto:${lead.email}`} className="text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    <span>{lead.email}</span>
                  </a>
                  <a href={`tel:${lead.phone}`} className="text-slate-600 hover:text-slate-800 dark:text-slate-350 dark:hover:text-white font-semibold flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    <span>{lead.phone}</span>
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Student Strength</span>
                <p className="font-semibold text-slate-800 dark:text-slate-205">{lead.studentStrength?.toLocaleString()}</p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Lead Source</span>
                <p className="font-semibold text-slate-800 dark:text-slate-205 capitalize">{lead.leadSource?.replace('_', ' ')}</p>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Program Interest</span>
                <p className="font-semibold text-slate-800 dark:text-slate-205">{lead.programInterest}</p>
              </div>

              {/* Owner Assignment (Admin only dropdown) */}
              <div className="space-y-1.5 md:col-span-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Assigned Sales Agent</span>
                {currentUser?.role === 'admin' ? (
                  <select
                    value={lead.assignedTo?._id || lead.assignedTo || ''}
                    onChange={handleAssigneeChange}
                    className="px-3.5 py-2 border border-slate-200 dark:border-slate-805 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm font-semibold text-slate-850 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 max-w-xs"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id || u.id} value={u._id || u.id}>{u.name} ({u.role.replace('_', ' ')})</option>
                    ))}
                  </select>
                ) : (
                  <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-sm">
                    <UserCheck className="h-4.5 w-4.5 text-indigo-500" />
                    <span>{lead.assignedUser?.name || 'Unassigned'}</span>
                  </p>
                )}
                <span className="text-[10px] text-slate-400 block pt-1.5">Created on {new Date(lead.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Tasks Section */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm text-left space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Pipeline Tasks</h3>
              <button
                onClick={() => setShowTaskForm(!showTaskForm)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            </div>

            {/* Task Add Form Inline */}
            {showTaskForm && (
              <form onSubmit={handleAddTaskSubmit} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-850 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400">Task Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Call to schedule curriculum demo"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400">Due Date *</label>
                    <input
                      type="datetime-local"
                      required
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-400">Assign To *</label>
                    <select
                      required
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                    >
                      <option value="">Select Recruiter</option>
                      {users.map((u) => (
                        <option key={u._id || u.id} value={u._id || u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTaskForm(false)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createTaskMutation.isPending}
                    className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold rounded-lg text-xs cursor-pointer flex items-center gap-1"
                  >
                    {createTaskMutation.isPending ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <span>Create</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Task list stream */}
            <div className="space-y-2">
              {lead.tasks?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No active tasks logged for this lead.</p>
              ) : (
                lead.tasks?.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <div 
                      key={task._id || task.id} 
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                        task.completed 
                          ? 'bg-slate-50/50 dark:bg-slate-950/20 border-slate-100 dark:border-slate-900 opacity-60' 
                          : overdue 
                            ? 'bg-rose-500/5 border-rose-250 dark:border-rose-900/40' 
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => updateTaskMutation.mutate({ taskId: task._id || task.id, completed: !task.completed })}
                          className="text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                        >
                          {task.completed 
                            ? <CheckSquare className="h-5 w-5 text-blue-600 fill-blue-50" /> 
                            : <Square className="h-5 w-5" />
                          }
                        </button>
                        <div>
                          <p className={`text-sm font-semibold ${task.completed ? 'line-through text-slate-450' : 'text-slate-800 dark:text-slate-200'}`}>
                            {task.title}
                          </p>
                          <span className={`text-[10px] font-semibold flex items-center gap-1.5 mt-0.5 ${overdue ? 'text-red-600' : 'text-slate-405'}`}>
                            {overdue && <AlertCircle className="h-3 w-3" />}
                            <span>Due: {new Date(task.dueDate).toLocaleString()}</span>
                            <span className="w-1 h-1 bg-slate-350 rounded-full inline-block"></span>
                            <span>Assignee: {getUserName(task.assignedTo)}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Interaction Timeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm text-left space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Interaction Timeline</h3>
              <button
                onClick={() => setShowInteractionForm(!showInteractionForm)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Log Interaction</span>
              </button>
            </div>

            {/* Inline Log Form */}
            {showInteractionForm && (
              <form onSubmit={handleLogInteractionSubmit} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-850 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400">Interaction Type</label>
                    <select
                      value={interactionType}
                      onChange={(e) => setInteractionType(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                    >
                      <option value="call">Phone Call</option>
                      <option value="email">Email Outreach</option>
                      <option value="meeting">Scheduled Meeting</option>
                      <option value="note">Internal Note</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-400">Log Date</label>
                    <input
                      type="date"
                      value={interactionDate}
                      onChange={(e) => setInteractionDate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-400">Discussion Notes *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g. Dean smith spoke highly of program training courses..."
                      value={interactionNotes}
                      onChange={(e) => setInteractionNotes(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-sm bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-300"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowInteractionForm(false)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={logInteractionMutation.isPending}
                    className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold rounded-lg text-xs cursor-pointer flex items-center gap-1"
                  >
                    {logInteractionMutation.isPending ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Logging...</span>
                      </>
                    ) : (
                      <span>Save Log</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Chronological stream list */}
            <div className="flow-root pt-2">
              {lead.interactions?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No interactions logged yet.</p>
              ) : (
                <ul className="-mb-8">
                  {lead.interactions?.map((act, actIdx) => (
                    <li key={act._id || act.id}>
                      <div className="relative pb-8">
                        {actIdx !== lead.interactions.length - 1 ? (
                          <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
                        ) : null}
                        <div className="relative flex space-x-3">
                          <div>
                            <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white dark:ring-slate-900 ${
                              act.type === 'note' ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                              act.type === 'call' ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' :
                              act.type === 'email' ? 'bg-indigo-50 text-indigo-650 dark:bg-indigo-900/30 dark:text-indigo-400' :
                              'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-450'
                            }`}>
                              {act.type === 'note' && <Clock className="h-4 w-4" />}
                              {act.type === 'call' && <Phone className="h-4 w-4" />}
                              {act.type === 'email' && <Mail className="h-4 w-4" />}
                              {act.type === 'meeting' && <Calendar className="h-4 w-4" />}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                            <div>
                              <p className="text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                                {act.notes}
                              </p>
                              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1.5 mt-1">
                                <span>Logged by agent</span>
                                <span className="w-1 h-1 bg-slate-300 rounded-full inline-block"></span>
                                <span>Type: <strong className="uppercase">{act.type}</strong></span>
                              </span>
                            </div>
                            <div className="text-right text-xs whitespace-nowrap text-slate-400 font-semibold">
                              <time>{new Date(act.date).toLocaleDateString()}</time>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI Co-Pilot Panel (1/3 width on desktop) */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6 text-left">
            
            {/* AI Banner Header */}
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Zap className="h-5 w-5 text-amber-400 fill-amber-400 animate-pulse" />
              <h3 className="font-bold text-base tracking-tight">AI Co-Pilot Panel</h3>
            </div>

            {/* Score Ring */}
            <div className="flex flex-col items-center py-4 space-y-3">
              {(lead.aiScore === null || lead.aiScore === undefined) ? (
                <div className="h-32 w-32 flex flex-col items-center justify-center gap-2 rounded-full border border-dashed border-indigo-500/30 animate-pulse bg-slate-950/40">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                  <p className="text-[11px] font-bold text-indigo-400 tracking-wider">Analyzing...</p>
                </div>
              ) : (
                <>
                  <div className="w-32 h-32 relative">
                    <CircularProgressbar
                      value={lead.aiScore}
                      text={`${lead.aiScore}`}
                      styles={buildStyles({
                        textSize: '24px',
                        pathColor: getScoreColor(lead.aiScore),
                        textColor: '#ffffff',
                        trailColor: '#1e293b',
                        strokeLinecap: 'round',
                      })}
                    />
                  </div>
                  <div className="text-center space-y-0.5">
                    <p className="text-xs text-slate-405 font-bold uppercase tracking-widest">Opportunity Rating</p>
                    <span className={`inline-block font-extrabold text-sm ${
                      lead.priority === 'High' ? 'text-rose-500' :
                      lead.priority === 'Medium' ? 'text-amber-500' :
                      'text-slate-400'
                    }`}>
                      {lead.priority} Priority Pipeline
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Next Best Action Box */}
            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl space-y-1.5 shadow-inner">
              <div className="flex items-center gap-1.5 text-blue-400 text-xs font-bold uppercase tracking-wider">
                <Zap className="h-4 w-4 text-amber-400 fill-amber-400" />
                <span>Next Best Action Recommendation</span>
              </div>
              <p className="text-sm font-bold text-blue-200 leading-relaxed">
                {lead.nextBestAction || 'Wait for AI pipeline output generation...'}
              </p>
            </div>

            {/* Outreach Email Generator */}
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <FileText className="h-4 w-4 text-indigo-400" />
                  <span>AI-Generated Outreach Template</span>
                </span>
              </div>
              <textarea
                readOnly
                value={lead.outreachEmail || 'Generating templates...'}
                rows={7}
                className="w-full text-xs bg-slate-950 text-slate-300 border border-slate-800 rounded-xl p-3.5 focus:outline-none scrollbar-thin select-all"
              />

              {/* Action Buttons row */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleCopyEmail}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </button>
                <button
                  onClick={handleSendEmail}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
                <button
                  onClick={() => regenerateAIMutation.mutate()}
                  disabled={regenerateAIMutation.isPending}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  {regenerateAIMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  <span>Regen</span>
                </button>
              </div>
            </div>

            {/* Action History / Bottom metadata */}
            <div className="pt-4 border-t border-slate-850 text-slate-500 text-[10px] space-y-1">
              <div className="flex justify-between">
                <span>AI Agent Core</span>
                <span className="font-semibold text-emerald-500">Idle</span>
              </div>
              <div className="flex justify-between">
                <span>Last Evaluation</span>
                <span className="font-semibold text-slate-400">
                  {new Date(lead.updatedAt).toLocaleTimeString()}
                </span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
