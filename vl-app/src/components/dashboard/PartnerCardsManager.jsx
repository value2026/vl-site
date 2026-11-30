import { useState } from 'react';
import {
  Plus, Pencil, Trash2, ChevronUp, ChevronDown,
  ExternalLink, Check, Image as ImageIcon, Globe
} from 'lucide-react';
import CloudinaryUploader from './CloudinaryUploader';
import { assetUrl } from '../../utils/url';

const THEME_OPTIONS = [
  { value: 'blue',    label: 'Blue',    dot: 'bg-blue-500' },
  { value: 'purple',  label: 'Purple',  dot: 'bg-purple-500' },
  { value: 'amber',   label: 'Amber',   dot: 'bg-amber-500' },
  { value: 'emerald', label: 'Emerald', dot: 'bg-emerald-500' },
  { value: 'rose',    label: 'Rose',    dot: 'bg-rose-500' },
  { value: 'indigo',  label: 'Indigo',  dot: 'bg-indigo-500' },
  { value: 'cyan',    label: 'Cyan',    dot: 'bg-cyan-500' },
];

const THEME_DOT_MAP = Object.fromEntries(THEME_OPTIONS.map(t => [t.value, t.dot]));

export default function PartnerCardsManager({
  items = [],
  onChange,
  onAutoSave,
  onConfirmRequest,
}) {
  const [editingId, setEditingId] = useState(null);

  const stableItems = items.map((item, idx) =>
    item._id || item.id
      ? { ...item, _id: item._id || item.id }
      : { ...item, _id: `partner-${idx}-${Math.random().toString(36).substring(2, 7)}` }
  );

  const updateItem = (idx, key, val) => {
    const next = stableItems.map((item, i) => (i === idx ? { ...item, [key]: val } : item));
    onChange(next);
  };

  const addPartner = () => {
    const newId = `partner-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const blank = {
      id: newId,
      _id: newId,
      name: '',
      logoUrl: '',
      websiteUrl: '',
      theme: THEME_OPTIONS[stableItems.length % THEME_OPTIONS.length].value,
    };
    onChange([blank, ...stableItems]);
    setEditingId(newId);
  };

  const removePartner = (idx) => {
    const target = stableItems[idx];
    const action = () => {
      const next = stableItems.filter((_, i) => i !== idx);
      onChange(next);
      if (onAutoSave) onAutoSave(next);
      if (editingId === target._id) setEditingId(null);
    };
    if (onConfirmRequest) {
      onConfirmRequest({
        title: 'Remove Partner Logo',
        message: `Are you sure you want to remove "${target.name || 'this partner'}"?`,
        onConfirm: action,
      });
    } else if (window.confirm(`Remove "${target.name || 'this partner'}"?`)) {
      action();
    }
  };

  const movePartner = (idx, dir) => {
    const j = idx + dir;
    if (j < 0 || j >= stableItems.length) return;
    const next = [...stableItems];
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {/* Header + Add New Logo button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-white">
            Collaborator &amp; Partner Logos ({stableItems.length})
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Click <strong>Edit</strong> on any partner to change its logo, name, or Link URL.
          </p>
        </div>
        <button
          type="button"
          onClick={addPartner}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Logo
        </button>
      </div>

      {/* Partner List */}
      <div className="space-y-3">
        {stableItems.map((partner, idx) => {
          const isEditing = editingId === partner._id;
          const dotClass = THEME_DOT_MAP[partner.theme] || 'bg-blue-500';
          const previewSrc = partner.logoUrl ? assetUrl(partner.logoUrl) : '';

          return (
            <div
              key={partner._id}
              className={`rounded-xl border transition-all ${
                isEditing
                  ? 'bg-slate-800/90 border-blue-500/40 shadow-lg shadow-blue-500/10'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/20'
              }`}
            >
              {/* Compact Summary Row */}
              <div className="flex items-center gap-3.5 p-3.5">
                {/* Logo Thumbnail */}
                <div className="w-14 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0 overflow-hidden">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={partner.name || 'Partner logo'}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                  )}
                </div>

                {/* Partner Name & Link URL */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotClass}`} />
                    <span className="text-sm font-semibold text-white truncate">
                      {partner.name || 'Untitled Partner'}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">#{idx + 1}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 min-w-0">
                    <Globe className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                    {partner.websiteUrl ? (
                      <a
                        href={partner.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 hover:underline truncate inline-flex items-center gap-1"
                        title={partner.websiteUrl}
                      >
                        <span className="truncate">{partner.websiteUrl}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500 italic">No Link URL set</span>
                    )}
                  </div>
                </div>

                {/* Actions: Reorder, Edit, Delete */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => movePartner(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePartner(idx, 1)}
                    disabled={idx === stableItems.length - 1}
                    title="Move down"
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(isEditing ? null : partner._id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isEditing
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                        : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {isEditing ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Done
                      </>
                    ) : (
                      <>
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removePartner(idx)}
                    title="Delete partner"
                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded Inline Edit Panel */}
              {isEditing && (
                <div className="border-t border-white/10 p-4 space-y-4 bg-slate-900/60 rounded-b-xl">
                  {/* Logo Upload / Change Logo */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2">
                      Logo Image (Upload or Change Logo — PNG / SVG / WebP)
                    </label>
                    <CloudinaryUploader
                      value={partner.logoUrl || ''}
                      onChange={url => updateItem(idx, 'logoUrl', url)}
                      label=""
                      objectFit="contain"
                      previewBg="bg-white"
                      changeLabel="Change Logo"
                    />
                    <div className="mt-2">
                      <label className="text-[11px] font-medium text-slate-400 block mb-1">
                        Logo Path / URL (optional manual override)
                      </label>
                      <input
                        type="text"
                        value={partner.logoUrl || ''}
                        onChange={e => updateItem(idx, 'logoUrl', e.target.value)}
                        placeholder="/logos/iit-bombay.png or https://..."
                        className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Partner Name & Theme */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Institute / Partner Name
                      </label>
                      <input
                        type="text"
                        value={partner.name || ''}
                        onChange={e => updateItem(idx, 'name', e.target.value)}
                        placeholder="e.g. IIT Bombay"
                        className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Color Theme
                      </label>
                      <select
                        value={partner.theme || 'blue'}
                        onChange={e => updateItem(idx, 'theme', e.target.value)}
                        className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        {THEME_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Link URL */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Link URL (Website opened when clicking the logo)
                    </label>
                    <input
                      type="url"
                      value={partner.websiteUrl || ''}
                      onChange={e => updateItem(idx, 'websiteUrl', e.target.value)}
                      placeholder="https://www.iitb.ac.in"
                      className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {stableItems.length === 0 && (
          <div className="text-center py-8 rounded-xl border border-dashed border-white/15 bg-white/[0.02]">
            <p className="text-slate-400 text-sm">No partner logos yet.</p>
            <button
              type="button"
              onClick={addPartner}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Logo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

