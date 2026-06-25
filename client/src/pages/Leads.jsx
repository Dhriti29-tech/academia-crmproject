import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { 
  Search, 
  Plus, 
  Eye, 
  Pencil, 
  Trash2, 
  Loader2, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  SlidersHorizontal,
  Mail,
  Phone,
  Building
} from 'lucide-react';

import { getLeads, createLead, updateLeadStatus, deleteLead, updateLead } from '../api/leads';
import { useAuthStore } from '../store/authStore';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogClose 
} from '../components/ui/Dialog';

// Form validation schema
const leadFormSchema = z.object({
  name: z.string().min(1, 'Institution Name is required'),
  location: z.string().min(1, 'Location is required'),
  contactPerson: z.string().min(1, 'Contact Person is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  institutionType: z.enum(['Tier1', 'Tier2', 'Engineering', 'Management', 'Medical', 'Arts']),
  studentStrength: z.preprocess(
    (val) => (val === '' ? 0 : Number(val)), 
    z.number().int().nonnegative('Student strength must be 0 or greater')
  ),
  programInterest: z.string().min(1, 'Program interest is required'),
  leadSource: z.enum(['referral', 'website', 'cold_outreach', 'event', 'linkedin']),
});

export default function Leads() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Search, Pagination & Filter States
  const [searchVal, setSearchVal] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Dropdown UI status state
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Modal Editing States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);

  // React Hook Form
  const { 
    register, 
    handleSubmit, 
    reset, 
    formState: { errors } 
  } = useForm({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: '',
      location: '',
      contactPerson: '',
      email: '',
      phone: '',
      institutionType: 'Engineering',
      studentStrength: 1000,
      programInterest: '',
      leadSource: 'website'
    }
  });

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchVal);
      setPage(1); // Reset to page 1 on new search
    }, 400);
    return () => clearTimeout(handler);
  }, [searchVal]);

  // Reset page when filters change
  const handleFilterChange = (setter, val) => {
    setter(val);
    setPage(1);
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = () => setOpenDropdownId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Query leads (refetching every 10s to dynamically load AI scores)
  const { data, isLoading, isPlaceholderData } = useQuery({
    queryKey: ['leads', page, debouncedSearch, statusFilter, priorityFilter, typeFilter],
    queryFn: () => getLeads({
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
      institutionType: typeFilter || undefined,
    }),
    refetchInterval: 10000, // Sync every 10s
    placeholderData: (prev) => prev,
  });

  // Mutations
  const createLeadMutation = useMutation({
    mutationFn: (data) => createLead(data),
    onSuccess: () => {
      toast.success('Lead added — AI scoring in progress...');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setIsModalOpen(false);
      reset();
    },
    onError: (err) => {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to create lead');
    }
  });

  const updateLeadMutation = useMutation({
    mutationFn: ({ id, data }) => updateLead(id, data),
    onSuccess: () => {
      toast.success('Lead updated successfully');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setIsModalOpen(false);
      setEditingLead(null);
      reset();
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to update lead');
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateLeadStatus(id, status),
    onSuccess: () => {
      toast.success('Status updated successfully');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to update status');
    }
  });

  const deleteLeadMutation = useMutation({
    mutationFn: (id) => deleteLead(id),
    onSuccess: () => {
      toast.success('Lead deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
    onError: (err) => {
      console.error(err);
      toast.error('Failed to delete lead');
    }
  });

  // Form Submit handler (Add/Edit)
  const onSubmit = (formData) => {
    if (editingLead) {
      updateLeadMutation.mutate({ id: editingLead.id, data: formData });
    } else {
      createLeadMutation.mutate(formData);
    }
  };

  // Open Modal in edit mode
  const handleOpenEdit = (lead, e) => {
    e.stopPropagation();
    setEditingLead(lead);
    reset({
      name: lead.name,
      location: lead.location,
      contactPerson: lead.contactPerson,
      email: lead.email,
      phone: lead.phone,
      institutionType: lead.institutionType,
      studentStrength: lead.studentStrength,
      programInterest: lead.programInterest,
      leadSource: lead.leadSource
    });
    setIsModalOpen(true);
  };

  // Open Modal in create mode
  const handleOpenCreate = () => {
    setEditingLead(null);
    reset({
      name: '',
      location: '',
      contactPerson: '',
      email: '',
      phone: '',
      institutionType: 'Engineering',
      studentStrength: 1000,
      programInterest: '',
      leadSource: 'website'
    });
    setIsModalOpen(true);
  };

  // Delete Action
  const handleDelete = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this lead?')) {
      deleteLeadMutation.mutate(id);
    }
  };

  // Status Styling
  const getStatusStyle = (status) => {
    switch (status) {
      case 'New Lead': return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
      case 'Contacted': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'Meeting Scheduled': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'Proposal Sent': return 'bg-amber-100 text-amber-805 dark:bg-amber-900/30 dark:text-amber-400';
      case 'Negotiation': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-405';
      case 'Closed': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  // Priority Pill Colors
  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'High': return 'bg-red-500/10 text-red-600 dark:text-red-400';
      case 'Medium': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
      default: return 'bg-slate-500/10 text-slate-600 dark:text-slate-400';
    }
  };

  // AI Score Style
  const getScoreStyle = (score) => {
    if (score === null || score === undefined) return 'text-slate-400';
    if (score < 40) return 'text-rose-600 dark:text-rose-450 font-bold';
    if (score <= 70) return 'text-amber-600 dark:text-amber-450 font-bold';
    return 'text-emerald-600 dark:text-emerald-450 font-bold';
  };

  const leads = data?.data?.leads || [];
  const pagination = data?.data?.pagination || { total: 0, page: 1, limit: 20, pages: 1 };
  const totalLeadsCount = pagination.total || 0;

  const statuses = ['New Lead', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Negotiation', 'Closed'];
  const priorities = ['Low', 'Medium', 'High'];
  const instTypes = ['Tier1', 'Tier2', 'Engineering', 'Management', 'Medical', 'Arts'];

  return (
    <div className="space-y-6 font-sans">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>Institutions</span>
            <span className="text-sm font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
              {totalLeadsCount} Total
            </span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage B2B outreach pipeline database.</p>
        </div>

        {/* Dialog Add Institution Modal Trigger */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white font-semibold rounded-xl shadow-md shadow-indigo-650/15 transition-all text-sm cursor-pointer"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Add Institution</span>
          </button>

          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="text-left border-b border-slate-100 dark:border-slate-800 pb-3">
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                {editingLead ? 'Edit Institution' : 'Add New Institution'}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2 text-left">
              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Institution Name *</label>
                  <input
                    type="text"
                    {...register('name')}
                    placeholder="e.g. Stanford University"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.name && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.name.message}</p>}
                </div>

                {/* Location */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Location *</label>
                  <input
                    type="text"
                    {...register('location')}
                    placeholder="e.g. California, USA"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.location && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.location.message}</p>}
                </div>

                {/* Contact Person */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Contact Person *</label>
                  <input
                    type="text"
                    {...register('contactPerson')}
                    placeholder="e.g. Dr. Arthur Dent"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.contactPerson && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.contactPerson.message}</p>}
                </div>

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Email Address *</label>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="e.g. contact@college.edu"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.email && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.email.message}</p>}
                </div>

                {/* Phone */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Phone Number *</label>
                  <input
                    type="text"
                    {...register('phone')}
                    placeholder="e.g. +1 555-0192"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.phone && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.phone.message}</p>}
                </div>

                {/* Institution Type */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Institution Type</label>
                  <select
                    {...register('institutionType')}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  >
                    {instTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Student Strength */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Student Strength</label>
                  <input
                    type="number"
                    {...register('studentStrength')}
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.studentStrength && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.studentStrength.message}</p>}
                </div>

                {/* Lead Source */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Lead Source</label>
                  <select
                    {...register('leadSource')}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  >
                    <option value="website">Website</option>
                    <option value="referral">Referral</option>
                    <option value="cold_outreach">Cold Outreach</option>
                    <option value="event">Event</option>
                    <option value="linkedin">LinkedIn</option>
                  </select>
                </div>

                {/* Program Interest */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-slate-500">Program Interest *</label>
                  <input
                    type="text"
                    {...register('programInterest')}
                    placeholder="e.g. AI & ML Curriculum Integration Bootcamps"
                    className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
                  />
                  {errors.programInterest && <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.programInterest.message}</p>}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-4">
                <DialogClose asChild>
                  <button
                    type="button"
                    className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer"
                  >
                    Cancel
                  </button>
                </DialogClose>
                <button
                  type="submit"
                  disabled={createLeadMutation.isPending || updateLeadMutation.isPending}
                  className="px-5 py-2 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-all shadow-md shadow-indigo-650/10 cursor-pointer"
                >
                  {(createLeadMutation.isPending || updateLeadMutation.isPending) ? (
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    <span>{editingLead ? 'Save Changes' : 'Create Institution'}</span>
                  )}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter and Search Bar controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-left">
        {/* Search */}
        <div className="relative lg:col-span-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name or location..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200 placeholder-slate-400 font-medium"
          />
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange(setStatusFilter, e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
          >
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Priority Dropdown */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={priorityFilter}
            onChange={(e) => handleFilterChange(setPriorityFilter, e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
          >
            <option value="">All Priorities</option>
            {priorities.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {/* Institution Type Dropdown */}
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={typeFilter}
            onChange={(e) => handleFilterChange(setTypeFilter, e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/60 dark:text-slate-200"
          >
            <option value="">All Types</option>
            {instTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Leads Table Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden text-left">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-450">
                <th className="px-6 py-4">Institution</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4 text-center">Student Strength</th>
                <th className="px-6 py-4">Program Interest</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Priority</th>
                <th className="px-6 py-4 text-center">AI Score</th>
                <th className="px-6 py-4">Assigned To</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {isLoading ? (
                [1, 2, 3, 4].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-12 bg-slate-200 dark:bg-slate-800 rounded mx-auto"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded-full"></div></td>
                    <td className="px-6 py-4"><div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto"></div></td>
                    <td className="px-6 py-4"><div className="h-5 w-8 bg-slate-200 dark:bg-slate-800 rounded mx-auto"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded ml-auto"></div></td>
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-slate-400">
                    {(!searchVal && !statusFilter && !priorityFilter && !typeFilter) ? (
                      <div className="flex flex-col items-center justify-center py-10 space-y-4">
                        <svg className="w-16 h-16 text-slate-350 dark:text-slate-650" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <h4 className="text-slate-700 dark:text-slate-305 font-bold text-base">No Institutions Registered</h4>
                        <p className="text-slate-500 text-xs max-w-sm">Start building your pipeline by adding your first educational institution partner.</p>
                        <button
                          onClick={() => setIsModalOpen(true)}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-650/15"
                        >
                          Add your first institution
                        </button>
                      </div>
                    ) : (
                      <span>No institutions found matching criteria.</span>
                    )}
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr 
                    key={lead.id} 
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition-colors"
                  >
                    {/* Name */}
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                      <Link to={`/leads/${lead.id}`} className="hover:text-blue-600 transition-colors">
                        {lead.name}
                      </Link>
                    </td>

                    {/* Location */}
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-medium">
                      {lead.location}
                    </td>

                    {/* Contact details */}
                    <td className="px-6 py-4 text-left">
                      <div className="font-semibold text-slate-800 dark:text-slate-300">{lead.contactPerson}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span>{lead.email}</span>
                      </div>
                    </td>

                    {/* Strength */}
                    <td className="px-6 py-4 text-center font-medium text-slate-600 dark:text-slate-300">
                      {lead.studentStrength?.toLocaleString()}
                    </td>

                    {/* Interest */}
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-450 truncate max-w-[200px]" title={lead.programInterest}>
                      {lead.programInterest}
                    </td>

                    {/* Status Badge + Inline Dropdown */}
                    <td className="px-6 py-4 relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === lead.id ? null : lead.id);
                        }}
                        className={`px-3 py-1 text-xs font-bold rounded-full border border-transparent hover:border-slate-300 hover:shadow-sm cursor-pointer transition-all ${getStatusStyle(lead.status)}`}
                      >
                        {lead.status}
                      </button>

                      {/* Dropdown Menu */}
                      {openDropdownId === lead.id && (
                        <div 
                          className="absolute left-6 mt-1 z-50 w-44 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 text-left"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {statuses.map((status) => (
                            <button
                              key={status}
                              onClick={() => {
                                updateStatusMutation.mutate({ id: lead.id, status });
                                setOpenDropdownId(null);
                              }}
                              className={`w-full px-3 py-2 text-xs font-semibold rounded-lg text-left transition-colors ${
                                lead.status === status
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Priority */}
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getPriorityStyle(lead.priority)}`}>
                        {lead.priority}
                      </span>
                    </td>

                    {/* AI Score */}
                    <td className="px-6 py-4 text-center">
                      {(lead.aiScore === null || lead.aiScore === undefined) ? (
                        <div className="flex items-center justify-center gap-1.5 animate-pulse text-indigo-500 font-semibold text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                          <span>Analyzing...</span>
                        </div>
                      ) : (
                        <span className={getScoreStyle(lead.aiScore)}>
                          {lead.aiScore}
                        </span>
                      )}
                    </td>

                    {/* Assigned User */}
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-350 font-semibold">
                      {lead.assignedUser?.name || 'Unassigned'}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-2">
                        {/* View details */}
                        <button
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          title="View Details"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {/* Edit button */}
                        <button
                          onClick={(e) => handleOpenEdit(lead, e)}
                          title="Edit"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        {/* Delete button (Admin Only) */}
                        {user?.role === 'admin' && (
                          <button
                            onClick={(e) => handleDelete(lead.id, e)}
                            title="Delete"
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-500 hover:text-white hover:bg-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Row Footer */}
        {!isLoading && leads.length > 0 && (
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400 font-semibold">
              Showing page {page} of {pagination.pages} ({totalLeadsCount} records)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isPlaceholderData}
                className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-850 rounded-lg text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 disabled:pointer-events-none dark:hover:bg-slate-800 dark:text-slate-305 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages || isPlaceholderData}
                className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-850 rounded-lg text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 disabled:pointer-events-none dark:hover:bg-slate-800 dark:text-slate-305 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
