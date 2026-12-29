import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2, Users, X, Pencil } from 'lucide-react';
import { formatBDT, generateId, PROJECT_COLORS, PROJECT_ICONS } from '../lib/types';
import { ProjectIcon } from './ProjectIcon';
import { TransactionRow } from './TransactionRow';

export function ProjectsView({
  projectSummaries,
  selectedProjectId,
  onSelectProject,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddEntryForProject,
  onDeleteTx,
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('home');
  const [color, setColor] = useState('teal');

  const selectedProject = projectSummaries.find((p) => p.id === selectedProjectId);

  const openCreateModal = () => {
    setEditingProject(null);
    setName('');
    setBudget('');
    setDescription('');
    setIcon('home');
    setColor('teal');
    setShowCreate(true);
  };

  const openEditModal = (proj) => {
    setEditingProject(proj);
    setName(proj.name || '');
    setBudget(proj.budget ? String(proj.budget) : '');
    setDescription(proj.description || '');
    setIcon(proj.icon || 'home');
    setColor(proj.color || 'teal');
    setShowCreate(true);
  };

  const closeModal = () => {
    setShowCreate(false);
    setEditingProject(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingProject) {
      onUpdateProject?.({
        id: editingProject.id,
        name: name.trim(),
        budget: Number(budget) || 0,
        description: description.trim(),
        icon,
        color,
      });
    } else {
      onAddProject({
        id: generateId('proj'),
        name: name.trim(),
        budget: Number(budget) || 0,
        description: description.trim(),
        icon,
        color,
        createdAt: new Date().toISOString(),
      });
    }
    setName('');
    setBudget('');
    setDescription('');
    closeModal();
  };

  const renderProjectModal = () => {
    if (!showCreate) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px]">
        <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">
              {editingProject ? 'কার্ড এডিট করুন' : 'নতুন কাজের কার্ড তৈরি করুন'}
            </h3>
            <button
              onClick={closeModal}
              className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">কার্ডের নাম</label>
              <input
                type="text"
                required
                placeholder="যেমন: ল্যাপটপ কেনা, গ্রামের জমি"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                আনুমানিক বাজেট (ঐচ্ছিক, ৳)
              </label>
              <input
                type="number"
                placeholder="যেমন: 50000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ছোট বিবরণ (ঐচ্ছিক)</label>
              <input
                type="text"
                placeholder="কিসের জন্য এই হিসাব"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">আইকন বেছে নিন</label>
              <div className="grid grid-cols-6 gap-2">
                {PROJECT_ICONS.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setIcon(ic.id)}
                    className={`py-2.5 rounded-xl border flex flex-col items-center justify-center transition ${
                      icon === ic.id
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <ProjectIcon icon={ic.id} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">রঙ</label>
              <div className="flex gap-2">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    className={`h-8 flex-1 rounded-xl bg-gradient-to-br ${c.gradient} transition ${
                      color === c.id ? 'ring-2 ring-offset-2 ring-slate-900' : 'opacity-70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm"
            >
              {editingProject ? 'পরিবর্তন সেভ করুন' : 'কার্ড তৈরি করুন'}
            </button>
          </form>
        </div>
      </div>
    );
  };

  // Detailed Project Card View
  if (selectedProject) {
    const colorCfg = PROJECT_COLORS.find((c) => c.id === selectedProject.color) || PROJECT_COLORS[0];

    return (
      <div className="space-y-4 pb-4">
        <button
          onClick={() => onSelectProject(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> সব কার্ডে ফিরে যান
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 lg:items-start">
          <div className="lg:col-span-5 space-y-4">
        {/* Project Hero */}
        <div className={`rounded-3xl bg-gradient-to-br ${colorCfg.gradient} p-5 text-white shadow-lg`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                <ProjectIcon icon={selectedProject.icon} className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold">{selectedProject.name}</h2>
                {selectedProject.description && (
                  <p className="text-xs text-white/80 mt-0.5">{selectedProject.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => openEditModal(selectedProject)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
                title="কার্ডের নাম ও তথ্য এডিট করুন"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`"${selectedProject.name}" কার্ডটি মুছে ফেলবেন? (লেনদেনগুলো থেকে যাবে)`)) {
                    onDeleteProject(selectedProject.id);
                    onSelectProject(null);
                  }
                }}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
                title="কার্ড মুছুন"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-5">
            <div className="bg-white/15 rounded-2xl p-3">
              <p className="text-[11px] text-white/80">মোট খরচ</p>
              <p className="text-sm sm:text-base font-extrabold mt-0.5 tabular-nums">
                {formatBDT(selectedProject.totalSpent)}
              </p>
            </div>
            <div className="bg-white/15 rounded-2xl p-3">
              <p className="text-[11px] text-white/80">ধার নেওয়া</p>
              <p className="text-sm sm:text-base font-extrabold mt-0.5 tabular-nums">
                {formatBDT(selectedProject.totalBorrowed)}
              </p>
            </div>
            <div className="bg-black/20 rounded-2xl p-3">
              <p className="text-[11px] text-white/80">ধার বাকি</p>
              <p className="text-sm sm:text-base font-extrabold mt-0.5 tabular-nums">
                {formatBDT(selectedProject.totalOwedOnProject)}
              </p>
            </div>
          </div>

          {selectedProject.budget > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-white/90 mb-1">
                <span>বাজেট অগ্রগতি ({selectedProject.progress}%)</span>
                <span>{formatBDT(selectedProject.budget)}</span>
              </div>
              <div className="h-2 bg-white/25 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full"
                  style={{ width: `${selectedProject.progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => onAddEntryForProject(selectedProject.id)}
          className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          এই কার্ডে খরচ বা ধার যোগ করুন
        </button>

        {/* People Breakdown inside Project */}
        {selectedProject.peopleBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
              <Users className="w-4 h-4 text-teal-600" />
              কার সাথে কত হিসাব
            </h3>
            <div className="space-y-2.5">
              {selectedProject.peopleBreakdown.map((pb) => (
                <div
                  key={pb.person}
                  className="flex items-center justify-between py-2 border-b last:border-0 border-slate-100"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{pb.person}</p>
                    <p className="text-[11px] text-slate-500">
                      {pb.sent > 0 && `পাঠিয়েছি: ${formatBDT(pb.sent)}`}
                      {pb.sent > 0 && pb.borrowed > 0 && ' • '}
                      {pb.borrowed > 0 && `ধার নিয়েছি: ${formatBDT(pb.borrowed)}`}
                    </p>
                  </div>
                  {pb.netLoan !== 0 && (
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        pb.netLoan < 0
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {pb.netLoan < 0
                        ? `পাবে ${formatBDT(Math.abs(pb.netLoan))}`
                        : `পাবো ${formatBDT(pb.netLoan)}`}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Transactions in this project */}
        </div>
        <div className="lg:col-span-7 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">
            এই কার্ডের সব এন্ট্রি ({selectedProject.txs.length})
          </h3>
          {selectedProject.txs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              এখনো কোনো এন্ট্রি নেই।
            </div>
          ) : (
            selectedProject.txs.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} onDelete={onDeleteTx} />
            ))
          )}
        </div>
        </div>
        {renderProjectModal()}
      </div>
    );
  }

  // All Project Cards Grid
  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">কাজের কার্ড</h2>
          <p className="text-xs text-slate-500">বাড়ি, বাইক, মোবাইল বা যেকোনো কাজের আলাদা হিসাব</p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
        >
          <Plus className="w-4 h-4" /> নতুন কার্ড
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 lg:gap-4">
        {projectSummaries.map((proj) => {
          const colorCfg = PROJECT_COLORS.find((c) => c.id === proj.color) || PROJECT_COLORS[0];
          return (
            <button
              key={proj.id}
              onClick={() => onSelectProject(proj.id)}
              className="text-left bg-white rounded-3xl p-4 border border-slate-100 shadow-xs hover:border-teal-300 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${colorCfg.gradient} text-white flex items-center justify-center shrink-0`}
                >
                  <ProjectIcon icon={proj.icon} className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  {proj.txs.length}টি হিসাব
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-3">{proj.name}</h3>
              {proj.description && (
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{proj.description}</p>
              )}

              <div className="flex items-end justify-between mt-4">
                <div>
                  <p className="text-[11px] text-slate-500">মোট খরচ</p>
                  <p className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {formatBDT(proj.totalSpent)}
                  </p>
                </div>
                {proj.totalOwedOnProject > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] font-semibold text-rose-500">ধার বাকি</p>
                    <p className="text-sm font-bold text-rose-600 tabular-nums">
                      {formatBDT(proj.totalOwedOnProject)}
                    </p>
                  </div>
                )}
              </div>

              {proj.budget > 0 && (
                <div className="mt-3">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${colorCfg.gradient}`}
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>{proj.progress}% সম্পন্ন</span>
                    <span>বাজেট {formatBDT(proj.budget)}</span>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Create / Edit Project Modal */}
      {renderProjectModal()}
    </div>
  );
}
