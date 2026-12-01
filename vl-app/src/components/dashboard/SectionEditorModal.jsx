import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  X, Save, Plus, Trash2, ChevronDown, ChevronUp,
  Bold, Italic, List, Heading2, Link2, Undo, Redo, Image as ImageIcon,
  Search, FlaskConical, Check, Loader2, CheckCircle2, FileJson, Maximize, Minimize,
  Download, UploadCloud
} from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import CloudinaryUploader from './CloudinaryUploader';
import ConfirmModal from './ConfirmModal';
import PartnerCardsManager from './PartnerCardsManager';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import { DEFAULT_SOCIAL_LINKS, SOCIAL_PLATFORM_OPTIONS } from '../../utils/socialLinks';

const LinkModalContext = createContext(null);

// ── In-App Styled Link Insertion Modal ─────────────────────────
function InsertLinkModal({ config, onClose }) {
  const [text, setText] = useState('Click Here');
  const [url, setUrl] = useState('https://www.vlab.co.in');

  useEffect(() => {
    if (config) {
      setText(config.defaultText || 'Click Here');
      setUrl(config.defaultUrl || 'https://www.vlab.co.in');
    }
  }, [config]);

  if (!config) return null;

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!url.trim()) return;
    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://') && !cleanUrl.startsWith('/') && !cleanUrl.startsWith('#')) {
      cleanUrl = 'https://' + cleanUrl;
    }
    config.onInsert(text.trim() || cleanUrl, cleanUrl);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2 text-white font-bold">
            <Link2 className="w-5 h-5 text-blue-400" />
            <span>Insert Interactive Link</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Link Display Text</label>
            <input
              type="text"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="e.g. Visit www.vlab.co.in or Click Here"
              className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Web URL</label>
            <input
              type="text"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="e.g. https://www.vlab.co.in"
              className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Quick Presets */}
          <div>
            <span className="text-[11px] font-medium text-slate-400 block mb-1.5">Quick Presets:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'www.vlab.co.in', url: 'https://www.vlab.co.in' },
                { label: 'Amrita VALUE', url: 'https://vlab.amrita.edu' },
                { label: 'Nodal Centres', url: '/nodal-centres' },
                { label: 'Workshops', url: '/workshop' },
              ].map(p => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => {
                    setUrl(p.url);
                    if (!text || text === 'Click Here') setText(p.label);
                  }}
                  className="px-2 py-1 rounded text-xs bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5" />
              Insert Link
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Tiptap toolbar ────────────────────────────────────────────
function ToolbarButton({ onClick, active, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-2 rounded-lg text-sm transition-colors ${
        active
          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
          : 'text-slate-400 hover:text-white hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

function TiptapEditor({ content, onChange, placeholder = 'Start writing…' }) {
  const openLinkModal = useContext(LinkModalContext);
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || '');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  if (!editor) return null;

  const addLink = () => {
    if (openLinkModal) {
      openLinkModal({
        defaultText: 'Link',
        defaultUrl: 'https://www.vlab.co.in',
        onInsert: (_txt, url) => {
          editor.chain().focus().setLink({ href: url }).run();
        }
      });
    }
  };

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 p-2 bg-white/5 border-b border-white/10">
        <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
          <Bold className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
          <Italic className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Heading">
          <Heading2 className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet list">
          <List className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={addLink} active={editor.isActive('link')} title="Link">
          <Link2 className="w-4 h-4" />
        </ToolbarButton>
        <div className="w-px h-5 bg-white/10 mx-1" />
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} title="Undo">
          <Undo className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} title="Redo">
          <Redo className="w-4 h-4" />
        </ToolbarButton>
      </div>
      <EditorContent
        editor={editor}
        className="prose prose-invert prose-sm max-w-none p-4 min-h-[120px] text-slate-200 focus:outline-none [&_.ProseMirror]:outline-none"
      />
    </div>
  );
}

// ── Repeatable rows ───────────────────────────────────────────
function RepeatableList({ label, items = [], onChange, fields, onConfirmRequest, onAutoSave }) {
  const openLinkModal = useContext(LinkModalContext);
  // Ensure items have stable IDs for React keys
  const stableItems = items.map(item => {
    if (!item._id) return { ...item, _id: Math.random().toString(36).substring(2, 9) };
    return item;
  });

  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkJson, setBulkJson] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const add = () => {
    const blank = { _id: Math.random().toString(36).substring(2, 9) };
    fields.forEach(f => {
      blank[f.key] = f.type === 'select' && f.options?.length ? f.options[0].value : '';
      if (f.key === 'date') {
        const today = new Date();
        blank[f.key] = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      }
    });
    onChange([blank, ...stableItems]);
  };

  const handleBulkImport = () => {
    if (!bulkJson.trim()) return;
    try {
      let newItems = [];
      const text = bulkJson.trim();
      
      if (text.startsWith('[')) {
        // Parse as JSON
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error("JSON must be an array of objects");
        newItems = parsed.map(item => ({ ...item, _id: Math.random().toString(36).substring(2, 9) }));
      } else {
        // Parse as TSV or CSV
        const lines = text.split('\n');
        if (lines.length < 2) throw new Error("Need at least a header row and one data row for CSV/TSV");
        const delimiter = lines[0].includes('\t') ? '\t' : ',';
        
        const parseLine = (line) => {
          if (delimiter === '\t') return line.split('\t').map(v => v.trim());
          let result = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' && line[i+1] === '"') {
               current += '"'; i++;
            } else if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === delimiter && !inQuotes) {
              result.push(current); current = '';
            } else {
              current += char;
            }
          }
          result.push(current);
          return result.map(v => v.trim());
        };

        const headers = parseLine(lines[0]);
        const fieldKeys = fields.map(f => f.key);
        
        newItems = lines.slice(1).map(line => {
          if (!line.trim()) return null;
          const values = parseLine(line);
          const obj = { _id: Math.random().toString(36).substring(2, 9) };
          headers.forEach((header, idx) => {
            if (fieldKeys.includes(header)) {
              obj[header] = values[idx] || '';
            }
          });
          fieldKeys.forEach(fk => {
             if (obj[fk] === undefined) obj[fk] = '';
          });
          return obj;
        }).filter(Boolean);
      }
      
      onChange([...newItems, ...stableItems]);
      setShowBulkImport(false);
      setBulkJson('');
    } catch (err) {
      alert("Invalid format: " + err.message);
    }
  };

  const loadExampleJson = () => {
    const exampleItem = {};
    fields.forEach(f => {
      exampleItem[f.key] = f.placeholder || `value`;
    });
    setBulkJson(JSON.stringify([exampleItem], null, 2));
  };

  const loadExampleCsv = () => {
    const headers = fields.map(f => f.key).join(',');
    const values = fields.map(f => `"${f.placeholder || 'value'}"`).join(',');
    
    const csvContent = `${headers}\n${values}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'bulk_import_template.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      setBulkJson(text);
    };
    reader.readAsText(file);
    e.target.value = null; // reset
  };

  const remove = (i) => {
    const action = () => {
      const next = stableItems.filter((_, idx) => idx !== i);
      onChange(next);
      if (onAutoSave) onAutoSave(next);
    };
    if (onConfirmRequest) {
      onConfirmRequest({ title: 'Remove Item', message: 'Are you sure you want to remove this item?', onConfirm: action });
    } else if (window.confirm('Are you sure you want to remove this item?')) {
      action();
    }
  };

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(new Set(stableItems.map(i => i._id)));
    } else {
      setSelectedItems(new Set());
    }
  };

  const toggleSelection = (id, checked) => {
    const next = new Set(selectedItems);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedItems(next);
  };

  const removeSelected = () => {
    if (selectedItems.size === 0) return;
    const msg = `Are you sure you want to delete ${selectedItems.size} selected items?`;
    const action = () => {
      const next = stableItems.filter(item => !selectedItems.has(item._id));
      onChange(next);
      if (onAutoSave) onAutoSave(next);
      setSelectedItems(new Set());
      setIsSelectionMode(false);
    };
    if (onConfirmRequest) {
      onConfirmRequest({ title: 'Delete Selected', message: msg, onConfirm: action });
    } else if (window.confirm(msg)) {
      action();
    }
  };

  const removeAll = () => {
    const action = () => {
      onChange([]);
      if (onAutoSave) onAutoSave([]);
      setSelectedItems(new Set());
      setIsSelectionMode(false);
    };
    if (onConfirmRequest) {
      onConfirmRequest({ title: 'Delete All Items', message: `Are you sure you want to delete all ${label}? This cannot be undone.`, onConfirm: action });
    } else if (window.confirm(`Are you sure you want to delete all ${label}? This cannot be undone.`)) {
      action();
    }
  };

  const update = (i, key, val) => {
    const next = stableItems.map((item, idx) => idx === i ? { ...item, [key]: val } : item);
    onChange(next);
  };
  const move = (i, dir) => {
    const next = [...stableItems];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const containerClasses = isFullScreen 
    ? "fixed inset-0 z-[100] bg-slate-950 p-6 sm:p-10 overflow-y-auto animate-in zoom-in-95 duration-200"
    : "";

  return (
    <div className={containerClasses}>
      {isFullScreen && (
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10">
          <button onClick={() => setIsFullScreen(false)} className="p-2 text-slate-400 hover:text-white bg-white/5 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-bold text-white">Editing: {label}</h2>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {!isFullScreen && <label className="text-sm font-medium text-slate-300">{label}</label>}
          
          {items.length > 0 && !isSelectionMode && (
            <button
              type="button"
              onClick={() => setIsSelectionMode(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
            >
              Select / Delete Items
            </button>
          )}

          {items.length > 0 && isSelectionMode && (
            <div className="flex items-center gap-3 bg-slate-800/50 px-3 py-1.5 rounded-lg border border-white/5">
              <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-300 hover:text-white">
                <input
                  type="checkbox"
                  checked={selectedItems.size === stableItems.length && stableItems.length > 0}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500/20 bg-slate-900 cursor-pointer"
                />
                <span className="font-medium text-xs">Select All</span>
              </label>
              
              {selectedItems.size > 0 && (
                <>
                  <div className="w-px h-4 bg-white/20" />
                  <button
                    type="button"
                    onClick={removeSelected}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete ({selectedItems.size})
                  </button>
                </>
              )}
              {selectedItems.size === 0 && (
                <>
                  <div className="w-px h-4 bg-white/20" />
                  <button
                    type="button"
                    onClick={removeAll}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All
                  </button>
                </>
              )}
              
              <div className="w-px h-4 bg-white/20" />
              <button
                type="button"
                onClick={() => { setIsSelectionMode(false); setSelectedItems(new Set()); }}
                className="text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isFullScreen && (
            <button
              type="button"
              onClick={() => setIsFullScreen(true)}
              title="Full Screen Editor"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
            >
              <Maximize className="w-3.5 h-3.5" /> Full Screen
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBulkImport(!showBulkImport)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" /> Bulk Import
          </button>
          <button
            type="button"
            onClick={add}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
      </div>
      
      {showBulkImport && (
        <div className="mb-4 p-5 rounded-xl bg-blue-500/5 border border-blue-500/20 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-2">
            <div>
              <h4 className="text-sm font-bold text-blue-300">Bulk Import (JSON / CSV / TSV)</h4>
              <p className="text-xs text-blue-200/70 mt-0.5">
                Upload a CSV file, paste from Excel, or paste JSON array.
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <label className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-colors cursor-pointer flex items-center gap-1">
                <UploadCloud className="w-3.5 h-3.5" /> Upload CSV
                <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={handleFileUpload} />
              </label>
              <button
                type="button"
                onClick={loadExampleCsv}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-colors flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Template
              </button>
            </div>
          </div>
          
          <textarea
            value={bulkJson}
            onChange={e => setBulkJson(e.target.value)}
            rows={6}
            className="w-full bg-slate-900 border border-blue-500/30 rounded-lg px-4 py-3 text-sm text-slate-300 placeholder-slate-600 font-mono resize-y focus:outline-none focus:border-blue-500"
            placeholder="[{&quot;title&quot;: &quot;Example&quot;}, ...]"
          />
          <div className="flex justify-end mt-3 gap-3">
            <button
              type="button"
              onClick={() => setShowBulkImport(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkImport}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-500 hover:bg-blue-600 text-white shadow-lg transition-colors"
            >
              Parse & Add
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {stableItems.map((item, i) => (
          <div key={item._id} className={`p-3 rounded-xl border space-y-2 animate-in fade-in slide-in-from-top-4 duration-300 transition-colors ${
            selectedItems.has(item._id) ? 'bg-blue-500/10 border-blue-500/30' : 'bg-white/5 border-white/10'
          }`}>
            <div className="flex items-center justify-between mb-1">
              {isSelectionMode ? (
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-500 font-mono hover:text-white transition-colors">
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item._id)}
                    onChange={(e) => toggleSelection(item._id, e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500/20 bg-slate-900 cursor-pointer"
                  />
                  #{i + 1}
                </label>
              ) : (
                <span className="text-xs text-slate-500 font-mono">#{i + 1}</span>
              )}
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => move(i, -1)} className="p-1 text-slate-500 hover:text-white rounded" disabled={i === 0}>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => move(i, 1)} className="p-1 text-slate-500 hover:text-white rounded" disabled={i === stableItems.length - 1}>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => remove(i)} className="p-1 text-red-400 hover:text-red-300 rounded ml-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {fields.map(f => (
              <div key={f.key}>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-400 font-medium block">{f.label}</label>
                </div>
                {f.type === 'select' ? (
                  <select
                    value={item[f.key] || f.options?.[0]?.value || ''}
                    onChange={e => update(i, f.key, e.target.value)}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500/50 cursor-pointer"
                  >
                    {f.options?.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea
                    value={item[f.key] || ''}
                    onChange={e => update(i, f.key, e.target.value)}
                    rows={2}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 resize-y focus:outline-none focus:border-red-500/50"
                    placeholder={f.placeholder || ''}
                  />
                ) : f.type === 'image' ? (
                  <CloudinaryUploader
                    value={item[f.key] || ''}
                    onChange={url => update(i, f.key, url)}
                    label=""
                  />
                ) : (
                  <input
                    type="text"
                    value={item[f.key] || ''}
                    onChange={e => update(i, f.key, e.target.value)}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50"
                    placeholder={f.placeholder || ''}
                  />
                )}
              </div>
            ))}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-slate-600 text-sm text-center py-4">No items yet. Click "Add Item" to start.</p>
        )}
      </div>
    </div>
  );
}

const UNIVERSAL_BLOCK_FIELDS = [
  {
    key: 'type',
    label: 'Block Type',
    type: 'select',
    options: [
      { value: 'paragraph',  label: '📝 Paragraph / Text' },
      { value: 'heading',    label: '📌 Heading 2 (H2)' },
      { value: 'subheading', label: '🏷️ Subheading (H3)' },
      { value: 'note',       label: '💡 Callout Note / Highlight Box' },
      { value: 'link',       label: '🔗 Link / Action Button' },
      { value: 'image',      label: '🖼️ Custom Image' },
    ],
  },
  {
    key: 'text',
    label: 'Content / Text (Supports links like www.vlab.co.in or [Text](url))',
    type: 'textarea',
    placeholder: 'Enter paragraph text, heading, or link display title...',
  },
  {
    key: 'linkUrl',
    label: 'Target Link URL (optional, for link/button/image)',
    type: 'text',
    placeholder: 'https://www.vlab.co.in',
  },
  {
    key: 'imageUrl',
    label: '🖼️ Image File / URL (for Image Block)',
    type: 'image',
  },
];

const UNIVERSAL_CUSTOM_FIELDS = [
  { key: 'label', label: 'Custom Field Label / Title', placeholder: 'e.g. Working Hours, Eligibility, Contact' },
  { key: 'value', label: 'Field Value (Supports links & formatting)', type: 'textarea', placeholder: 'e.g. Mon-Fri 9:00 AM - 5:00 PM or www.vlab.co.in' },
];

// ── Field configs per section type (with image fields) ────────
const REPEATABLE_CONFIGS = {
  hero: {
    stats: {
      label: 'Hero Stats Counter Badges',
      fields: [
        { key: 'n',     label: 'Stat Value / Number', placeholder: 'e.g. 37, 340, 2 Lakh+' },
        { key: 'label', label: 'Stat Label',          placeholder: 'e.g. Total Labs, Experiments' },
        {
          key: 'icon',
          label: 'Icon',
          type: 'select',
          options: [
            { value: 'landmark', label: 'Landmark / Labs' },
            { value: 'flask',    label: 'Flask / Experiments' },
            { value: 'users',    label: 'Users / Students' },
            { value: 'atom',     label: 'Atom / Science' },
            { value: 'grad',     label: 'Graduation Cap' },
            { value: 'book',     label: 'Book / Learning' },
            { value: 'layers',   label: 'Layers / Assets' },
          ],
        },
        {
          key: 'color',
          label: 'Accent Color',
          type: 'select',
          options: [
            { value: 'rose',    label: 'Rose / Red' },
            { value: 'blue',    label: 'Blue / Cyan' },
            { value: 'emerald', label: 'Emerald / Green' },
            { value: 'purple',  label: 'Purple / Violet' },
            { value: 'amber',   label: 'Amber / Gold' },
          ],
        },
      ],
    },
    simulations: {
      label: 'Hero Showcase Simulations',
      fields: [
        { key: 'imageUrl',    label: 'Simulation Preview Image', type: 'image' },
        { key: 'tag',         label: 'Category / Tag Badge', placeholder: 'e.g. PHYSICS, BIOTECHNOLOGY' },
        { key: 'title',       label: 'Simulation Title', placeholder: 'Simple Pendulum Simulation' },
        { key: 'description', label: 'Short Description', placeholder: 'Interactive virtual lab simulation...', type: 'textarea' },
        { key: 'institution', label: 'Institution Name', placeholder: 'Amrita Vishwa Vidyapeetham' },
        { key: 'duration',    label: 'Duration', placeholder: '15 min' },
        { key: 'difficulty',  label: 'Difficulty', placeholder: 'Intermediate' },
        { key: 'experiments', label: 'Experiments Count', placeholder: '1' },
        { key: 'href',        label: 'Link URL', placeholder: '/labs or /experiment/...' },
      ],
    },
  },
  cta: {
    cards: {
      label: 'CTA Cards',
      fields: [
        { key: 'imageUrl',    label: '🖼 Card Image / Icon',  type: 'image' },
        { key: 'title',       label: 'Card Title',             placeholder: 'Download Brochure' },
        { key: 'description', label: 'Description',            placeholder: 'Description…', type: 'textarea' },
        { key: 'action',      label: 'Button Label',           placeholder: 'Download PDF' },
        { key: 'href',        label: 'Link URL',               placeholder: '/page-or-url' },
        { key: 'gradient',    label: 'Gradient (Tailwind)',    placeholder: 'from-primary-800 to-primary-900' },
      ],
    },
  },
  sponsors: {
    sponsors: {
      label: 'Partner Cards',
      fields: [
        { key: 'logoUrl',    label: '🖼 Logo Image (Upload PNG / SVG / WebP)', type: 'image' },
        { key: 'name',       label: 'Institute / Partner Name', placeholder: 'IIT Bombay' },
        {
          key: 'theme',
          label: 'Color Theme',
          type: 'select',
          options: [
            { value: 'blue',    label: '🔵 Blue (e.g. IIT Bombay)' },
            { value: 'purple',  label: '🟣 Purple (e.g. IIT Delhi)' },
            { value: 'amber',   label: '🟠 Amber / Gold (e.g. IIT Madras)' },
            { value: 'emerald', label: '🟢 Emerald / Green' },
            { value: 'rose',    label: '🔴 Rose / Red' },
            { value: 'indigo',  label: '🔮 Indigo' },
            { value: 'cyan',    label: '🌐 Cyan / Teal' },
          ],
        },
        { key: 'websiteUrl', label: 'Website URL (optional click link)', placeholder: 'https://www.iitb.ac.in' },
      ],
    },
  },
  outreach_stats: {
    stats: {
      label: 'Stat Cards',
      fields: [
        { key: 'icon',   label: 'Emoji Icon',              placeholder: '🎓' },
        { key: 'value',  label: 'Number (digits only)',    placeholder: '236237' },
        { key: 'suffix', label: 'Suffix (e.g. + or %)',   placeholder: '+' },
        { key: 'label',  label: 'Stat Label',              placeholder: 'Registered Users' },
        { key: 'sub',    label: 'Sub-label (optional)',    placeholder: 'On Amrita Virtual Labs' },
      ],
    },
  },
  news: {
    items: {
      label: 'News Items',
      fields: [
        { key: 'imageUrl',  label: '🖼 Thumbnail Image',  type: 'image' },
        { key: 'title',     label: 'Headline',             placeholder: 'Article title…' },
        { key: 'excerpt',   label: 'Excerpt',              placeholder: 'Short summary…', type: 'textarea' },
        { key: 'category',  label: 'Category',             placeholder: 'Milestone' },
        { key: 'date',      label: 'Date',                 placeholder: 'June 28, 2025' },
        { key: 'href',      label: 'Link URL',             placeholder: '/news/article-slug' },
      ],
    },
  },
  media: {
    videos: {
      label: 'Videos List',
      fields: [
        { key: 'thumbnailUrl', label: '🖼 Video Thumbnail Image', type: 'image' },
        { key: 'title',        label: 'Video Title',             placeholder: 'Amrita VALUE Virtual Labs Introduction' },
        { key: 'duration',     label: 'Duration / Subtitle',     placeholder: '3:05 · Official Overview' },
        { key: 'videoUrl',     label: 'YouTube Video URL',       placeholder: 'https://www.youtube.com/watch?v=...' },
      ],
    },
  },
  publications_list: {
    items: {
      label: 'Publication Items',
      fields: [
        { key: 'year',         label: 'Year',                      placeholder: 'e.g. 2025' },
        { key: 'type',         label: 'Publication Type',          placeholder: 'Journal Article or Conference Paper' },
        { key: 'title',        label: 'Paper Title',               placeholder: 'Paper Title…', type: 'textarea' },
        { key: 'authors',      label: 'Authors',                   placeholder: 'Renuka S., Sasikumar P., Aravindh P.' },
        { key: 'journal',      label: 'Journal / Venue Name',      placeholder: 'Mathematics or Frontiers in Education' },
        { key: 'researchArea', label: 'Research Area (Discipline)', placeholder: 'e.g. Mathematics, Education Technology' },
        { key: 'doi',          label: 'Publication Link / DOI URL', placeholder: 'https://doi.org/...' },
        { key: 'pdfUrl',       label: 'PDF Download URL',          placeholder: 'https://... or /files/paper.pdf' },
      ],
    },
  },
  project_overview: {
    stats: {
      label: 'Overview Stat Cards',
      fields: [
        { key: 'n', label: 'Stat Value / Number', placeholder: 'e.g. 37, 340, 2 Lakh+' },
        { key: 'l', label: 'Stat Label',          placeholder: 'e.g. Total Labs, Experiments' },
      ],
    },
  },
  project_timeline: {
    items: {
      label: 'Timeline Items',
      fields: [
        { key: 'year',  label: 'Year',  placeholder: '2024' },
        { key: 'title', label: 'Title', placeholder: 'Major Milestone' },
        { key: 'desc',  label: 'Description', placeholder: 'Description of the milestone', type: 'textarea' },
      ],
    },
  },
  project_objectives: {
    items: {
      label: 'Objective Items',
      fields: [
        { key: 'text', label: 'Objective', placeholder: 'Provide remote access to labs...', type: 'textarea' },
      ],
    },
  },
  workshop_list: {
    items: {
      label: 'Workshops',
      fields: [
        { key: 'title',       label: 'Title',       placeholder: 'Faculty Development...' },
        { key: 'date',        label: 'Date',        placeholder: 'August 12–13, 2025' },
        { key: 'location',    label: 'Location',    placeholder: 'IIT Bombay, Mumbai' },
        { key: 'mode',        label: 'Mode',        placeholder: 'Hybrid, In-person, Online' },
        { key: 'seats',       label: 'Seats',       placeholder: '60' },
        { key: 'description', label: 'Description', placeholder: 'Short description...', type: 'textarea' },
        { key: 'color',       label: 'Color Theme', placeholder: 'from-blue-600 to-blue-800' },
      ],
    },
  },
  nc_about: {
    stats: {
      label: 'Programme Stats',
      fields: [
        { key: 'title', label: 'Stat Value (e.g. 500+)', placeholder: '500+' },
        { key: 'sub',   label: 'Stat Label',             placeholder: 'Registered Institutions' },
        { key: 'icon',  label: 'Icon (Users, Globe, Award)', placeholder: 'Users' },
      ],
    },
  },
  nc_benefits: {
    items: {
      label: 'Benefits',
      fields: [
        { key: 'text', label: 'Benefit', placeholder: 'Free access to all 700+ virtual labs...', type: 'textarea' },
      ],
    },
  },
  nc_list: {
    items: {
      label: 'Centres',
      fields: [
        { key: 'name',     label: 'Name',     placeholder: 'BITS Pilani' },
        { key: 'location', label: 'Location', placeholder: 'Pilani, Rajasthan' },
        { key: 'category', label: 'Category', placeholder: 'Engineering / Science' },
        { key: 'active',   label: 'Active (true/false)', placeholder: 'true' },
      ],
    },
  },
  nc_inaugurations: {
    items: {
      label: 'Inauguration Events',
      fields: [
        { key: 'year',        label: 'Year',        placeholder: '2024' },
        { key: 'title',       label: 'Title',       placeholder: 'Nodal Centre Inauguration...' },
        { key: 'location',    label: 'Location',    placeholder: 'Coimbatore, Tamil Nadu' },
        { key: 'description', label: 'Description', placeholder: 'Launch of...', type: 'textarea' },
        { key: 'attendees',   label: 'Attendees',   placeholder: '200+' },
        { key: 'status',      label: 'Status',      placeholder: 'Completed / Upcoming' },
      ],
    },
  },
  nc_unique_id: {
    features: {
      label: 'Features List',
      fields: [
        { key: 'icon',  label: 'Icon (e.g. KeyRound, Users, Award)', placeholder: 'KeyRound' },
        { key: 'title', label: 'Feature Title',        placeholder: 'Institutional Login' },
        { key: 'desc',  label: 'Description',          placeholder: 'A dedicated login ID...', type: 'textarea' },
      ],
    },
  },
  nc_apply: {
    eligibilityItems: {
      label: 'Eligibility Criteria',
      fields: [
        { key: 'text', label: 'Criterion', placeholder: 'Recognised college or university in India', type: 'textarea' },
      ],
    },
    steps: {
      label: 'Application Steps',
      fields: [
        { key: 'step',  label: 'Step Number', placeholder: '01' },
        { key: 'title', label: 'Step Title',  placeholder: 'Download EOI Form' },
        { key: 'desc',  label: 'Description', placeholder: 'Download the Expression of Interest form...', type: 'textarea' },
      ],
    },
  },
  nc_demo: {
    highlights: {
      label: 'Feature Highlights',
      fields: [
        { key: 'icon',  label: 'Icon (MonitorPlay, Users, CheckCircle2, Award, Globe)', placeholder: 'MonitorPlay' },
        { key: 'title', label: 'Highlight Title', placeholder: 'Live Walkthrough' },
        { key: 'desc',  label: 'Description',     placeholder: 'A live guided tour of the Virtual Labs platform...', type: 'textarea' },
      ],
    },
    onlineReqItems: {
      label: 'Online Training Requirements',
      fields: [
        { key: 'text', label: 'Requirement', placeholder: 'Laptop/Computer with ≥2 Mbps internet' },
      ],
    },
    offlineReqItems: {
      label: 'Offline Training Requirements',
      fields: [
        { key: 'text', label: 'Requirement', placeholder: 'Computer lab with individual internet access' },
      ],
    },
  },
  footer: {
    socialLinks: {
      label: 'Social Media Links',
      fields: [
        {
          key: 'platform',
          label: 'Platform',
          type: 'select',
          options: SOCIAL_PLATFORM_OPTIONS,
        },
        { key: 'label', label: 'Display Label (Tooltip)', placeholder: 'e.g. YouTube, LinkedIn, Instagram' },
        { key: 'href',  label: 'Profile / Page URL', placeholder: 'https://www.youtube.com/@...' },
      ],
    },
    importantLinks: {
      label: 'Important Links',
      fields: [
        { key: 'label', label: 'Link Text', placeholder: 'Amrita University' },
        { key: 'href', label: 'URL', placeholder: 'https://...' },
      ],
    },
    phoneNumbers: {
      label: 'Contact Phone Numbers',
      fields: [
        { key: 'number', label: 'Phone Number', placeholder: '+91 9446 007 135' },
        { key: 'label',  label: 'Label / Note (optional)', placeholder: 'e.g. Main Helpline, Toll Free' },
      ],
    },
    customFields: {
      label: 'Custom Contact Fields',
      fields: UNIVERSAL_CUSTOM_FIELDS,
    },
  },
  workshop_intro: {
    blocks: {
      label: 'Custom Dynamic Content Blocks & Links',
      fields: UNIVERSAL_BLOCK_FIELDS,
    },
  },
};

// ── Simple text input ─────────────────────────────────────────
function TextField({ label, value, onChange, placeholder, multiline = false, helperText = null }) {
  const cls = "w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50 transition-colors";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="text-sm font-medium text-slate-300 block">{label}</label>
        {Boolean(value) && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
            title={`Clear ${label}`}
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>
      {multiline ? (
        <textarea value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3} className={`${cls} resize-y`} />
      ) : (
        <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cls} />
      )}
      {helperText && <p className="text-xs text-slate-400 mt-1">{helperText}</p>}
    </div>
  );
}

// ── Reusable Training Registration Form Fields Builder ────────
function TrainingFormFieldsBuilder({ questions = [], onChange, setConfirmConfig, loading = false }) {
  const handleAddField = () => {
    const newQ = {
      id: Date.now().toString(),
      text: 'New Field',
      type: 'text',
      placeholder: '',
      required: true,
      options: [],
    };
    onChange([...(questions || []), newQ]);
  };

  const handleMove = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const handleRemove = (idx, label) => {
    setConfirmConfig({
      title: 'Delete Form Field',
      message: `Are you sure you want to delete "${label || 'this field'}"?`,
      onConfirm: () => {
        const next = [...questions];
        next.splice(idx, 1);
        onChange(next);
      },
    });
  };

  const handleUpdate = (idx, patch) => {
    onChange(questions.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-xs text-slate-400">
          Add, edit, reorder, or delete Training Registration Form fields. Changes apply to both the Nodal Centres Demo tab and the Free Demo modal.
        </p>
        <button
          type="button"
          onClick={handleAddField}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md transition-colors flex-shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add New Field
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-slate-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading form fields…
        </div>
      ) : (
        <div className="space-y-4 max-h-[520px] overflow-y-auto pr-2">
          {(questions || []).map((q, idx) => {
            const needsOptions = ['select', 'radio', 'checkbox'].includes(q.type);
            const supportsPlaceholder = ['text', 'email', 'textarea'].includes(q.type || 'text');
            return (
              <div key={q.id || idx} className="p-4 bg-slate-800 rounded-xl border border-slate-700 relative">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Field #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="px-2 py-1 text-xs rounded bg-slate-700 hover:bg-slate-600 text-slate-200 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === questions.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="px-2 py-1 text-xs rounded bg-slate-700 hover:bg-slate-600 text-slate-200 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx, q.text)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer"
                      title="Delete Field"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="text-xs font-medium text-slate-400 block mb-1">Field Type</label>
                    <select
                      value={q.type || 'text'}
                      onChange={e => {
                        const nextType = e.target.value;
                        const nextOpts = ['select', 'radio', 'checkbox'].includes(nextType) && (!q.options || q.options.length === 0)
                          ? ['Option 1', 'Option 2']
                          : (q.options || []);
                        handleUpdate(idx, { type: nextType, options: nextOpts });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="text">Short Text</option>
                      <option value="email">Email Address</option>
                      <option value="textarea">Long Text (Paragraph)</option>
                      <option value="select">Dropdown Select</option>
                      <option value="radio">Multiple Choice (Radio)</option>
                      <option value="checkbox">Checkboxes (Multi-select)</option>
                      <option value="date">Date Picker</option>
                      <option value="time">Time Picker</option>
                    </select>
                  </div>
                  <div className="flex items-end pb-1.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(q.required)}
                        onChange={e => handleUpdate(idx, { required: e.target.checked })}
                        className="rounded border-slate-600 text-blue-500 bg-slate-900 focus:ring-blue-500/50"
                      />
                      <span className="text-sm text-slate-300">Required Field</span>
                    </label>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="text-xs font-medium text-slate-400 block mb-1">Question / Field Label</label>
                  <input
                    type="text"
                    value={q.text || ''}
                    onChange={e => handleUpdate(idx, { text: e.target.value })}
                    placeholder="e.g. Name of the faculty member"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {supportsPlaceholder && (
                  <div className="mb-3">
                    <label className="text-xs font-medium text-slate-400 block mb-1">Placeholder Text (optional)</label>
                    <input
                      type="text"
                      value={q.placeholder || ''}
                      onChange={e => handleUpdate(idx, { placeholder: e.target.value })}
                      placeholder="e.g. Enter your answer..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                )}

                {needsOptions && (
                  <div>
                    <label className="text-xs font-medium text-slate-400 block mb-1">Options (one per line)</label>
                    <textarea
                      rows={3}
                      value={(q.options || []).join('\n')}
                      onChange={e => {
                        const opts = e.target.value.split('\n').map(s => s.trim()).filter(Boolean);
                        handleUpdate(idx, { options: opts });
                      }}
                      placeholder={"Option 1\nOption 2\nOption 3"}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            );
          })}
          {(!questions || questions.length === 0) && (
            <div className="text-center py-8 bg-slate-900/50 rounded-xl border border-dashed border-slate-700 text-slate-500 text-sm">
              No fields configured yet. Click "+ Add New Field" to start.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Section divider ───────────────────────────────────────────
function SectionDivider({ label }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <div className="flex-1 h-px bg-white/10" />
      <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{label}</span>
      <div className="flex-1 h-px bg-white/10" />
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────
export default function SectionEditorModal({ section, pageSlug = 'home', onClose, onSaved }) {
  const { token, API_URL } = useAuth();
  const queryClient = useQueryClient();

  const [title,    setTitle]    = useState(section.title    || '');
  const [subtitle, setSubtitle] = useState(section.subtitle || '');
  const [content,  setContent]  = useState(section.content  || {});
  const [experiments, setExperiments] = useState([]);
  const [expSearch,   setExpSearch]   = useState('');
  const [expLoading,  setExpLoading]  = useState(false);
  const [editingSimIdx, setEditingSimIdx] = useState(0);
  const [successMsg,  setSuccessMsg]  = useState('');
  const [confirmConfig, setConfirmConfig] = useState(null);
  const [linkModalConfig, setLinkModalConfig] = useState(null);
  const [trainingFormSection, setTrainingFormSection] = useState(null);
  const [trainingQuestions, setTrainingQuestions] = useState([]);
  const [trainingFormLoading, setTrainingFormLoading] = useState(false);

  useEffect(() => {
    if (section.sectionKey === 'featured_simulation') {
      const fetchExps = async () => {
        setExpLoading(true);
        try {
          const res = await api.get('/experiments/all/list');
          if (res.ok) {
            const data = await res.json();
            setExperiments(data);
          }
        } catch (err) {
          console.error('Error fetching experiments:', err);
        } finally {
          setExpLoading(false);
        }
      };
      fetchExps();
    } else if (section.sectionKey === 'nc_demo') {
      const fetchTrainingForm = async () => {
        setTrainingFormLoading(true);
        try {
          const res = await fetch(`${API_URL}/pages/nodal-centre-request/sections`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const sections = await res.json();
            const formSec = sections.find(s => s.sectionKey === 'formSchema');
            if (formSec) {
              setTrainingFormSection(formSec);
              setTrainingQuestions(formSec.content?.questions || []);
            }
          }
        } catch (err) {
          console.error('Error fetching training registration form schema:', err);
        } finally {
          setTrainingFormLoading(false);
        }
      };
      fetchTrainingForm();
    }
  }, [section.sectionKey, API_URL, token]);

  const setContentKey = useCallback((key, val) => {
    setContent(prev => ({ ...prev, [key]: val }));
  }, []);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const res = await fetch(`${API_URL}/pages/${pageSlug}/sections/${section.id}/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization:  `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to save');
      const saved = await res.json();

      // If editing nc_demo, also persist updated Training Registration Form fields to formSchema
      if (section.sectionKey === 'nc_demo' && trainingFormSection?.id) {
        const formRes = await fetch(`${API_URL}/pages/nodal-centre-request/sections/${trainingFormSection.id}/update`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization:  `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: payload.content?.formTitle !== undefined ? payload.content.formTitle : trainingFormSection.title,
            subtitle: trainingFormSection.subtitle,
            content: {
              ...(trainingFormSection.content || {}),
              availabilityBadge: payload.content?.availabilityBadge,
              trainingInfo: payload.content?.trainingInfo,
              onlineReqTitle: payload.content?.onlineReqTitle,
              onlineReqItems: payload.content?.onlineReqItems,
              offlineReqTitle: payload.content?.offlineReqTitle,
              offlineReqItems: payload.content?.offlineReqItems,
              formDisclaimer: payload.content?.formDisclaimer,
              submitButtonLabel: payload.content?.submitButtonLabel,
              successTitle: payload.content?.successTitle,
              successMessage: payload.content?.successMessage,
              questions: trainingQuestions,
            },
          }),
        });
        if (!formRes.ok) throw new Error('Failed to save Training Registration Form fields');
      }

      return saved;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`${pageSlug}-sections`] });
      queryClient.invalidateQueries({ queryKey: ['admin-page-sections', pageSlug] });
      if (section.sectionKey === 'nc_demo' || section.sectionKey === 'formSchema') {
        queryClient.invalidateQueries({ queryKey: ['nodal-centre-request-sections'] });
        queryClient.invalidateQueries({ queryKey: ['admin-page-sections', 'nodal-centre-request'] });
        queryClient.invalidateQueries({ queryKey: ['nodal-centres-sections'] });
      }
      setSuccessMsg('Saved successfully!');
      setTimeout(() => {
        setSuccessMsg('');
        onSaved?.();
        onClose();
      }, 1500);
    },
  });

  const handleSave = () => mutation.mutate({ title, subtitle, content });

  const autoSaveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await fetch(`${API_URL}/pages/${pageSlug}/sections/${section.id}/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization:  `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to auto-save');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`${pageSlug}-sections`] });
      queryClient.invalidateQueries({ queryKey: ['admin-page-sections', pageSlug] });
    },
  });

  const handleAutoSave = useCallback((key, updatedValue) => {
    autoSaveMutation.mutate({ title, subtitle, content: { ...content, [key]: updatedValue } });
  }, [autoSaveMutation, title, subtitle, content]);

  return (
    <LinkModalContext.Provider value={setLinkModalConfig}>
      <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative ml-auto h-full w-full max-w-4xl bg-slate-900 border-l border-white/10 flex flex-col shadow-2xl overflow-hidden animate-slide-in-right">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 flex-shrink-0">
          <div>
            <h2 className="text-white font-bold text-lg">Edit: {section.label}</h2>
            <p className="text-slate-400 text-xs mt-0.5">Changes go live immediately after saving</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* ── Common section meta ──────────────────────── */}
          {!pageSlug.includes('survey') && section.sectionKey !== 'hero' && (
            <>
              <SectionDivider label="Section Header" />
              <TextField label="Section Title" value={title} onChange={setTitle} placeholder="Section heading…" />
              <TextField 
                label="Section Subtitle" 
                value={subtitle} 
                onChange={setSubtitle} 
                placeholder="Supporting text…" 
                multiline 
                helperText="Supports web URLs (e.g. www.vlab.co.in) and Markdown links [Text](https://url)." 
              />
            </>
          )}

          {/* ── HERO ─────────────────────────────────────── */}
          {section.sectionKey === 'hero' && (
            <>
              <SectionDivider label={pageSlug.includes('survey') ? "Survey Header Content" : "Hero Content"} />
              {!pageSlug.includes('survey') && (
                <TextField label="Badge Text" value={content.badge} onChange={v => setContentKey('badge', v)} placeholder="Ministry of Education Initiative · NMEICT" />
              )}
              <TextField label="Main Heading (Use *asterisks* for blue gradient)" value={content.heading} onChange={v => setContentKey('heading', v)} placeholder={"Build Your Future with\n*Emerging Technologies*\nand Create Impact."} multiline />
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-300 block mb-2">Content Alignment</label>
                  <select 
                    value={content.contentAlignment || 'left'} 
                    onChange={e => setContentKey('contentAlignment', e.target.value)}
                    className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500/50"
                  >
                    <option value="left">Left Align</option>
                    <option value="center">Centre Align</option>
                    <option value="right">Right Align</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300 block mb-2">Highlight Gradient</label>
                  <select 
                    value={content.headingGradient || 'cyan-blue'} 
                    onChange={e => setContentKey('headingGradient', e.target.value)}
                    className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500/50"
                  >
                    <option value="cyan-blue">Cyan to Blue</option>
                    <option value="purple-pink">Purple to Pink</option>
                    <option value="orange-red">Orange to Red</option>
                    <option value="emerald-teal">Emerald to Teal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 block mb-2">Subheading (rich text — supports bold, links)</label>
                <TiptapEditor
                  content={content.subheading || ''}
                  onChange={v => setContentKey('subheading', v)}
                  placeholder="Access 1,800+ virtual experiments…"
                />
              </div>

              {pageSlug.includes('survey') ? (
                <>
                  <SectionDivider label="Survey Card Content" />
                  <TextField label="Card Heading" value={content.cardHeading} onChange={v => setContentKey('cardHeading', v)} placeholder="Ready to share your feedback?" />
                  <TextField label="Card Description" value={content.cardText} onChange={v => setContentKey('cardText', v)} placeholder="Please fill out the form below..." multiline />
                  <TextField label="Button Label" value={content.cardButtonLabel} onChange={v => setContentKey('cardButtonLabel', v)} placeholder="Open Survey Form" />
                  
                  <SectionDivider label="Custom Survey Form Builder" />
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-400">Build your custom survey form below.</p>
                      <button
                        type="button"
                        onClick={() => {
                          const newQ = { id: Date.now().toString(), type: 'text', label: 'New Question', required: true, options: [] };
                          setContentKey('questions', [...(content.questions || []), newQ]);
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        + Add Question
                      </button>
                    </div>
                    
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                      {(content.questions || []).map((q, idx) => (
                        <div key={q.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700 relative group">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmConfig({ title: 'Remove Question', message: 'Are you sure you want to remove this question?', onConfirm: () => {
                                const newQs = [...content.questions];
                                newQs.splice(idx, 1);
                                setContentKey('questions', newQs);
                              } })
                            }}
                            className="absolute top-3 right-3 text-slate-500 hover:text-red-500"
                            title="Remove Question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          
                          <div className="grid grid-cols-2 gap-4 mb-3 pr-8">
                            <div>
                              <label className="text-xs font-medium text-slate-400 block mb-1">Question Type</label>
                              <select
                                value={q.type}
                                onChange={e => {
                                  const newQs = [...content.questions];
                                  newQs[idx].type = e.target.value;
                                  if (e.target.value === 'radio' && !newQs[idx].options?.length) {
                                    newQs[idx].options = ['Option 1', 'Option 2'];
                                  }
                                  setContentKey('questions', newQs);
                                }}
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              >
                                <option value="text">Short Text</option>
                                <option value="textarea">Long Text (Paragraph)</option>
                                <option value="radio">Multiple Choice</option>
                                <option value="rating">1-5 Rating</option>
                              </select>
                            </div>
                            <div className="flex items-end pb-1">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={q.required}
                                  onChange={e => {
                                    const newQs = [...content.questions];
                                    newQs[idx].required = e.target.checked;
                                    setContentKey('questions', newQs);
                                  }}
                                  className="rounded border-slate-600 text-blue-500 bg-slate-900 focus:ring-blue-500/50"
                                />
                                <span className="text-sm text-slate-300">Required Field</span>
                              </label>
                            </div>
                          </div>
                          
                          <div className="mb-3">
                            <label className="text-xs font-medium text-slate-400 block mb-1">Question Text</label>
                            <input
                              type="text"
                              value={q.label}
                              onChange={e => {
                                const newQs = [...content.questions];
                                newQs[idx].label = e.target.value;
                                setContentKey('questions', newQs);
                              }}
                              placeholder="e.g. How would you rate this lab?"
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          
                          {q.type === 'radio' && (
                            <div>
                              <label className="text-xs font-medium text-slate-400 block mb-2">Options (comma separated)</label>
                              <input
                                type="text"
                                value={q.options?.join(', ') || ''}
                                onChange={e => {
                                  const newQs = [...content.questions];
                                  newQs[idx].options = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                                  setContentKey('questions', newQs);
                                }}
                                placeholder="Option 1, Option 2, Option 3"
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                      {(!content.questions || content.questions.length === 0) && (
                        <div className="text-center py-8 bg-slate-900/50 rounded-xl border border-dashed border-slate-700 text-slate-500 text-sm">
                          No questions added yet. Click "+ Add Question" to start.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <SectionDivider label="Background Image (optional)" />
                  <CloudinaryUploader
                    label="Hero Background Image — replaces the gradient if set"
                    value={content.backgroundImage || ''}
                    onChange={v => setContentKey('backgroundImage', v)}
                  />

                  <SectionDivider label="Call-to-Action Buttons" />
                  <div className="grid grid-cols-2 gap-4">
                    <TextField label="Primary Button Label" value={content.ctaPrimaryLabel} onChange={v => setContentKey('ctaPrimaryLabel', v)} placeholder="Explore Labs" />
                    <TextField label="Primary Button URL" value={content.ctaPrimaryHref} onChange={v => setContentKey('ctaPrimaryHref', v)} placeholder="/labs/biotechnology" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <TextField label="Secondary Button Label" value={content.ctaSecondaryLabel} onChange={v => setContentKey('ctaSecondaryLabel', v)} placeholder="Watch Demo" />
                    <TextField label="Secondary Button URL" value={content.ctaSecondaryHref} onChange={v => setContentKey('ctaSecondaryHref', v)} placeholder="https://youtube.com/…" />
                  </div>

                  <SectionDivider label="Display & Layout Options" />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                      <input
                        type="checkbox"
                        checked={content.showFloatingIcons !== false && content.showFloatingIcons !== 'false'}
                        onChange={e => setContentKey('showFloatingIcons', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-600 text-blue-500 bg-slate-900"
                      />
                      <span className="text-xs font-medium text-slate-200">Show Floating Icons</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                      <input
                        type="checkbox"
                        checked={content.showStats !== false && content.showStats !== 'false'}
                        onChange={e => setContentKey('showStats', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-600 text-blue-500 bg-slate-900"
                      />
                      <span className="text-xs font-medium text-slate-200">Show Stats Bar</span>
                    </label>
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
                      <input
                        type="checkbox"
                        checked={content.showShowcase !== false && content.showShowcase !== 'false'}
                        onChange={e => setContentKey('showShowcase', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-600 text-blue-500 bg-slate-900"
                      />
                      <span className="text-xs font-medium text-slate-200">Show Showcase Card</span>
                    </label>
                  </div>

                  <SectionDivider label="Stats Badges" />
                  <RepeatableList
                    label="Stats Counter Badges"
                    items={content.stats || []}
                    onChange={v => setContentKey('stats', v)}
                    onAutoSave={v => handleAutoSave('stats', v)}
                    fields={REPEATABLE_CONFIGS.hero.stats.fields}
                    onConfirmRequest={setConfirmConfig}
                  />

                  <SectionDivider label="Right-Side Simulation Showcase Card" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TextField
                      label="Showcase Button Label"
                      value={content.showcaseBtnLabel || ''}
                      onChange={v => setContentKey('showcaseBtnLabel', v)}
                      placeholder="Try Simulation"
                    />
                    <TextField
                      label="Carousel Auto-Rotate Interval (seconds)"
                      value={content.autoRotateSeconds ?? ''}
                      onChange={v => setContentKey('autoRotateSeconds', v)}
                      placeholder="5"
                    />
                  </div>
                  <p className="text-slate-400 text-xs -mt-1">
                    Add custom showcase slides below, or leave empty to automatically display experiments from your database / Featured Simulation section.
                  </p>
                  <RepeatableList
                    label="Hero Showcase Simulations"
                    items={content.simulations || []}
                    onChange={v => setContentKey('simulations', v)}
                    onAutoSave={v => handleAutoSave('simulations', v)}
                    fields={REPEATABLE_CONFIGS.hero.simulations.fields}
                    onConfirmRequest={setConfirmConfig}
                  />
                </>
              )}
            </>
          )}

          {/* ── FEATURED SIMULATION ──────────────────────── */}
          {section.sectionKey === 'featured_simulation' && (
            <>
              <SectionDivider label="Hero & Showcase Experiments (Multi-Simulation Carousel)" />
              <p className="text-slate-400 text-xs -mt-1 mb-2">
                Click any experiment below to add it to the Hero showcase. Multiple experiments will enable automatic rotation and 3-dot navigation controls.
              </p>

              {/* Configured Simulations List Badge & Cards */}
              {(() => {
                const simList = Array.isArray(content.simulations) && content.simulations.length > 0
                  ? content.simulations
                  : (content.title ? [{
                      id: content.experimentId || 'exp-1',
                      tag: content.tag || 'COMPUTER SCIENCE',
                      title: content.title,
                      description: content.description || '',
                      institution: content.institution || 'Amrita Vishwa Vidyapeetham',
                      duration: content.duration || '10 min',
                      difficulty: content.difficulty || 'Intermediate',
                      experiments: content.experiments || 1,
                      href: content.href || '/labs',
                      imageUrl: content.imageUrl || ''
                    }] : []);

                return simList.length > 0 ? (
                  <div className="space-y-2 mb-4 bg-slate-900/60 p-4 border border-white/10 rounded-2xl">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                      <span>Featured Carousel Experiments ({simList.length})</span>
                      <span className="text-[10px] text-purple-400 font-semibold lowercase">3-dot navigation enabled</span>
                    </div>

                    <div className="space-y-2">
                      {simList.map((s, idx) => (
                        <div key={s.id || idx} className="flex items-center justify-between gap-3 p-3 bg-slate-800 border border-white/10 rounded-xl">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-white text-sm font-semibold truncate">{s.title}</div>
                              <div className="text-slate-400 text-xs truncate">{s.tag} • {s.duration}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = simList.filter((_, i) => i !== idx);
                              setContent(prev => ({
                                ...prev,
                                simulations: updated,
                                ...(updated.length > 0 ? updated[0] : { title: '', description: '' })
                              }));
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0"
                            title="Remove from showcase"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Search box */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={expSearch}
                  onChange={e => setExpSearch(e.target.value)}
                  placeholder="Search experiments by name, lab or subject to add to hero showcase…"
                  className="w-full bg-slate-800 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500/40 transition-colors"
                />
              </div>

              {/* Experiment card grid */}
              {expLoading ? (
                <div className="flex items-center justify-center py-10 gap-3 text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Loading experiments…</span>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {experiments
                    .filter(x => {
                      const q = expSearch.toLowerCase();
                      return !q ||
                        x.title?.toLowerCase().includes(q) ||
                        x.lab?.title?.toLowerCase().includes(q) ||
                        x.lab?.subject?.title?.toLowerCase().includes(q);
                    })
                    .map(x => {
                      const currentSims = Array.isArray(content.simulations) && content.simulations.length > 0
                        ? content.simulations
                        : (content.title ? [{ title: content.title }] : []);
                      const isAdded = currentSims.some(s => s.id === x.id || s.title === x.title);

                      return (
                        <button
                          key={x.id}
                          type="button"
                          onClick={() => {
                            const newSimItem = {
                              id: x.id,
                              tag: (x.lab?.subject?.title || 'SCIENCE').toUpperCase(),
                              category: x.lab?.title || 'Virtual Lab',
                              title: x.title,
                              description: x.description || '',
                              duration: x.duration || '15 min',
                              difficulty: x.difficulty || 'Intermediate',
                              institution: 'Amrita Vishwa Vidyapeetham',
                              experiments: 1,
                              href: `/experiment/${x.id}`,
                              imageUrl: x.coverPic || x.lab?.coverPic || '',
                            };

                            setContent(prev => {
                              const existing = Array.isArray(prev.simulations) ? prev.simulations : [];
                              if (existing.some(s => s.id === x.id || s.title === x.title)) {
                                return prev;
                              }
                              const updated = [...existing, newSimItem];
                              return {
                                ...prev,
                                simulations: updated,
                                ...updated[0]
                              };
                            });
                          }}
                          className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
                            isAdded
                              ? 'bg-purple-900/40 border-purple-600/60 ring-1 ring-purple-500/40'
                              : 'bg-white/3 border-white/10 hover:bg-white/8 hover:border-white/20'
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            isAdded ? 'bg-purple-700' : 'bg-slate-700'
                          }`}>
                            {x.coverPic ? (
                              <img src={x.coverPic} alt="" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                              <FlaskConical className="w-4 h-4 text-white/70" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={`text-sm font-medium truncate ${
                              isAdded ? 'text-purple-200' : 'text-white'
                            }`}>{x.title}</div>
                            <div className="text-xs text-slate-500 truncate">
                              {x.lab?.subject?.title && <span className="text-slate-400">{x.lab.subject.title}</span>}
                              {x.lab?.title && <span> › {x.lab.title}</span>}
                            </div>
                          </div>
                          {isAdded ? (
                            <span className="text-xs font-bold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded">
                              Added
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400 group-hover:text-white">
                              + Add
                            </span>
                          )}
                        </button>
                      );
                    })}
                  {experiments.filter(x => {
                    const q = expSearch.toLowerCase();
                    return !q || x.title?.toLowerCase().includes(q) ||
                      x.lab?.title?.toLowerCase().includes(q) ||
                      x.lab?.subject?.title?.toLowerCase().includes(q);
                  }).length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-6">No experiments match your search.</p>
                  )}
                </div>
              )}

              {/* Active Simulation Selector & Per-Item Customization */}
              {(() => {
                const simList = Array.isArray(content.simulations) && content.simulations.length > 0
                  ? content.simulations
                  : (content.title ? [{
                      id: content.experimentId || 'exp-1',
                      tag: content.tag || 'COMPUTER SCIENCE',
                      category: content.category || 'Computer Science',
                      title: content.title,
                      description: content.description || '',
                      institution: content.institution || 'Amrita Vishwa Vidyapeetham',
                      duration: content.duration || '10 min',
                      difficulty: content.difficulty || 'Intermediate',
                      experiments: content.experiments || 1,
                      href: content.href || '/labs',
                      imageUrl: content.imageUrl || ''
                    }] : []);

                const activeIdx = Math.min(editingSimIdx, Math.max(0, simList.length - 1));
                const activeSim = simList[activeIdx] || {};

                const updateActiveSim = (field, value) => {
                  setContent(prev => {
                    const currentList = Array.isArray(prev.simulations) && prev.simulations.length > 0
                      ? [...prev.simulations]
                      : [{
                          id: prev.experimentId || 'exp-1',
                          tag: prev.tag || 'COMPUTER SCIENCE',
                          category: prev.category || 'Computer Science',
                          title: prev.title || '',
                          description: prev.description || '',
                          institution: prev.institution || 'Amrita Vishwa Vidyapeetham',
                          duration: prev.duration || '10 min',
                          difficulty: prev.difficulty || 'Intermediate',
                          experiments: prev.experiments || 1,
                          href: prev.href || '/labs',
                          imageUrl: prev.imageUrl || ''
                        }];

                    if (!currentList[activeIdx]) {
                      currentList[activeIdx] = {};
                    }

                    currentList[activeIdx] = {
                      ...currentList[activeIdx],
                      [field]: value
                    };

                    return {
                      ...prev,
                      [field]: activeIdx === 0 ? value : prev[field],
                      simulations: currentList
                    };
                  });
                };

                return (
                  <>
                    <SectionDivider label="Customise Spotlight Content" />
                    <p className="text-slate-400 text-xs -mt-2 mb-3">
                      Select which carousel simulation card you want to customise below.
                    </p>

                    {/* Tabs for Carousel Items */}
                    {simList.length > 1 && (
                      <div className="flex flex-wrap gap-2 mb-4 p-2 bg-slate-900/80 border border-white/10 rounded-xl">
                        {simList.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setEditingSimIdx(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                              activeIdx === idx
                                ? 'bg-purple-600 text-white shadow-md'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                            }`}
                          >
                            <span>#{idx + 1}</span>
                            <span className="max-w-[140px] truncate">{s.title || `Simulation ${idx + 1}`}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <TextField 
                        label={`Tag (Simulation #${activeIdx + 1})`} 
                        value={activeSim.tag || ''} 
                        onChange={v => updateActiveSim('tag', v)} 
                        placeholder="COMPUTER SCIENCE" 
                      />
                      <TextField 
                        label="Category" 
                        value={activeSim.category || ''} 
                        onChange={v => updateActiveSim('category', v)} 
                        placeholder="Quantum Computing Lab" 
                      />
                    </div>
                    <TextField 
                      label={`Simulation Title (Item #${activeIdx + 1})`} 
                      value={activeSim.title || ''} 
                      onChange={v => updateActiveSim('title', v)} 
                      placeholder="Simulation title…" 
                    />
                    <TextField 
                      label="Description" 
                      value={activeSim.description || ''} 
                      onChange={v => updateActiveSim('description', v)} 
                      placeholder="Describe the simulation…" 
                      multiline 
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <TextField 
                        label="Institution" 
                        value={activeSim.institution || ''} 
                        onChange={v => updateActiveSim('institution', v)} 
                        placeholder="Amrita Vishwa Vidyapeetham" 
                      />
                      <TextField 
                        label="Duration" 
                        value={activeSim.duration || ''} 
                        onChange={v => updateActiveSim('duration', v)} 
                        placeholder="10 min" 
                      />
                      <TextField 
                        label="Difficulty" 
                        value={activeSim.difficulty || ''} 
                        onChange={v => updateActiveSim('difficulty', v)} 
                        placeholder="Intermediate" 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <TextField 
                        label="No. of Experiments" 
                        value={activeSim.experiments || ''} 
                        onChange={v => updateActiveSim('experiments', v)} 
                        placeholder="1" 
                      />
                      <TextField 
                        label="Link URL (href)" 
                        value={activeSim.href || ''} 
                        onChange={v => updateActiveSim('href', v)} 
                        placeholder="/experiment/..." 
                      />
                    </div>

                    <SectionDivider label={`Preview Image (Item #${activeIdx + 1})`} />
                    <p className="text-slate-500 text-xs -mt-2">Upload or customise the right-panel image for this specific carousel item.</p>
                    <CloudinaryUploader
                      label={`Simulation Preview Image for Item #${activeIdx + 1}`}
                      value={activeSim.imageUrl || ''}
                      onChange={v => updateActiveSim('imageUrl', v)}
                    />
                  </>
                );
              })()}
            </>
          )}

          {/* ── CTA SECTION ──────────────────────────────── */}
          {section.sectionKey === 'cta' && (
            <>
              <SectionDivider label="CTA Settings" />
              <TextField label="Section Tag Label" value={content.sectionTag} onChange={v => setContentKey('sectionTag', v)} placeholder="Get Involved" />

              <SectionDivider label="CTA Cards (each has an image + text)" />
              <p className="text-slate-500 text-xs -mt-2">
                💡 Upload a card image to replace the default icon. Leave empty to use the default gradient icon.
              </p>
              <RepeatableList
                label="CTA Cards"
                items={content.cards || []}
                onChange={v => setContentKey('cards', v)}
                onAutoSave={v => handleAutoSave('cards', v)}
                fields={REPEATABLE_CONFIGS.cta.cards.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── SPONSORS ─────────────────────────────────── */}
          {section.sectionKey === 'sponsors' && (
            <>
              <SectionDivider label="Header & Badge Settings" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField 
                  label="Section Tag / Badge (Top)" 
                  value={content.sectionTag || ''} 
                  onChange={v => setContentKey('sectionTag', v)} 
                  placeholder="OUR SPONSORS" 
                  helperText="Badge pill displayed at the top with handshake icon"
                />
                <TextField 
                  label="Title Highlight Word" 
                  value={content.titleHighlight || ''} 
                  onChange={v => setContentKey('titleHighlight', v)} 
                  placeholder="Virtual Labs" 
                  helperText="Word highlighted with the blue/indigo gradient in the title"
                />
              </div>

              <SectionDivider label="National Initiative & MoE Details" />
              <TextField 
                label="Initiative Description" 
                value={content.initiativeText !== undefined ? content.initiativeText : (subtitle || '')} 
                onChange={v => {
                  setContentKey('initiativeText', v);
                  setSubtitle(v);
                }} 
                placeholder="This project is an initiative of the Ministry of Education (MoE) under the National Mission on Education through ICT. These experiments and virtual labs are hosted for open access through the main project website," 
                multiline 
                helperText="Summary text displayed beside the national emblem"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField 
                  label="Portal Website Link URL" 
                  value={content.portalUrl || ''} 
                  onChange={v => setContentKey('portalUrl', v)} 
                  placeholder="https://www.vlab.co.in" 
                />
                <TextField 
                  label="Portal Website Label" 
                  value={content.portalLabel || ''} 
                  onChange={v => setContentKey('portalLabel', v)} 
                  placeholder="www.vlab.co.in" 
                />
              </div>

              <div className="mt-2">
                <label className="text-sm font-medium text-slate-300 block mb-2">
                  🏛 National Emblem Image (Default: Satyameva Jayate)
                </label>
                <CloudinaryUploader
                  label=""
                  value={content.emblemUrl || ''}
                  onChange={v => setContentKey('emblemUrl', v)}
                />
                <p className="text-slate-500 text-xs mt-1">Leave empty to use the default official Satyameva Jayate emblem.</p>
              </div>

              <SectionDivider label="Divider Text" />
              <TextField 
                label="Partners Sub-divider Text" 
                value={content.partnersTag || ''} 
                onChange={v => setContentKey('partnersTag', v)} 
                placeholder="OUR PARTNERS" 
                helperText="Text shown on the horizontal divider above cards"
              />

              <SectionDivider label="Partner & Collaborator Logos" />
              <PartnerCardsManager
                items={content.sponsors || []}
                onChange={v => setContentKey('sponsors', v)}
                onAutoSave={v => handleAutoSave('sponsors', v)}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── OUTREACH STATS ───────────────────────────── */}
          {section.sectionKey === 'outreach_stats' && (
            <>
              <SectionDivider label="Outreach Stats Settings" />
              <TextField label="Section Tag" value={content.sectionTag} onChange={v => setContentKey('sectionTag', v)} placeholder="Outreach & Impact" />
              <TextField label="Footer Note" value={content.footerNote} onChange={v => setContentKey('footerNote', v)} placeholder="All statistical metrics updated periodically..." />

              <SectionDivider label="Stat Cards (Numbers, Labels & Icons)" />
              <p className="text-slate-500 text-xs -mt-2">
                💡 Enter numbers without commas (e.g. 236237). They will automatically format using Indian numbering system (2,36,237) with smooth counting animations.
              </p>
              <RepeatableList
                label="Stat Cards"
                items={content.stats || []}
                onChange={v => setContentKey('stats', v)}
                onAutoSave={v => handleAutoSave('stats', v)}
                fields={REPEATABLE_CONFIGS.outreach_stats.stats.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── LAB CATEGORIES ───────────────────────────── */}
          {section.sectionKey === 'lab_categories' && (
            <>
              <SectionDivider label="Lab Categories Settings" />
              <TextField label="Section Tag" value={content.sectionTag} onChange={v => setContentKey('sectionTag', v)} placeholder="Disciplines" />
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <p className="text-amber-300 text-sm">
                  ℹ️ Lab categories are currently driven by the <strong>Labs data</strong> in the codebase. Title and subtitle above will be used as the section header.
                </p>
              </div>
            </>
          )}

          {/* ── AD BANNER ────────────────────────────────── */}
          {section.sectionKey === 'ad_banner' && (
            <>
              <SectionDivider label="Advertisement Banner Settings" />
              <TextField label="Institution Name" value={content.institution} onChange={v => setContentKey('institution', v)} placeholder="Amrita Vishwa Vidyapeetham" />
              <TextField label="Ad Heading" value={content.heading} onChange={v => setContentKey('heading', v)} placeholder="PhD Admissions 2026" />
              <TextField label="Ad Description" value={content.description} onChange={v => setContentKey('description', v)} placeholder="Enter details about the programme, fellowships, etc." multiline />
              <div className="grid grid-cols-2 gap-4">
                <TextField label="Button Label" value={content.buttonLabel} onChange={v => setContentKey('buttonLabel', v)} placeholder="Apply Now" />
                <TextField label="Button Href / Target URL" value={content.buttonHref} onChange={v => setContentKey('buttonHref', v)} placeholder="https://amrita.edu/admissions" />
              </div>

              <SectionDivider label="Banner Background Image" />
              <CloudinaryUploader
                label="Custom Banner Image — displayed on the right/side panel of the ad"
                value={content.imageUrl || ''}
                onChange={v => setContentKey('imageUrl', v)}
              />
            </>
          )}

          {/* ── NEWS ─────────────────────────────────────── */}
          {section.sectionKey === 'news' && (
            <>
              <SectionDivider label="News Settings" />
              <div className="grid grid-cols-2 gap-4">
                <TextField label="Section Tag" value={content.sectionTag} onChange={v => setContentKey('sectionTag', v)} placeholder="Latest Updates" />
                <TextField label="View All Link URL" value={content.viewAllHref} onChange={v => setContentKey('viewAllHref', v)} placeholder="/news" />
              </div>

              <SectionDivider label="News Articles (each can have a thumbnail)" />
              <p className="text-slate-500 text-xs mt-1 mb-3">
                💡 The first item is displayed as a large featured card. Items 2–4 appear as a side list.
              </p>
              <RepeatableList
                label="News Items"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.news.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── MEDIA ────────────────────────────────────── */}
          {section.sectionKey === 'media' && (
            <>
              <SectionDivider label="Media Settings" />
              <TextField label="Section Tag" value={content.sectionTag} onChange={v => setContentKey('sectionTag', v)} placeholder="Media" />

              <SectionDivider label="Videos Grid (Add/Edit Videos)" />
              <p className="text-slate-500 text-xs mt-1 mb-3">
                💡 Add multiple videos to showcase them side-by-side in a responsive grid layout.
              </p>
              <RepeatableList
                label="Videos list shown on Home page"
                items={content.videos || []}
                onChange={v => setContentKey('videos', v)}
                onAutoSave={v => handleAutoSave('videos', v)}
                fields={REPEATABLE_CONFIGS.media.videos.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── PUBLICATIONS ────────────────────────────────── */}
          {section.sectionKey === 'publications_list' && (
            <>
              <SectionDivider label="Publication Settings" />
              <SectionDivider label="Research Publications (Ordered by Year)" />
              <p className="text-slate-500 text-xs -mt-2">
                💡 Add papers here. The frontend will group them automatically by year.
              </p>
              <RepeatableList
                label="Publications Items"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.publications_list.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── PROJECT ─────────────────────────────────────── */}
          {section.sectionKey === 'project_hero' && (
            <>
              <SectionDivider label="Project Hero Settings" />
              <TextField
                label="Section Tag Badge"
                value={content.tag || ''}
                onChange={v => setContentKey('tag', v)}
                placeholder="About the Project"
              />
            </>
          )}

          {section.sectionKey === 'project_overview' && (
            <>
              <SectionDivider label="Overview Content" />
              <TextField
                label="Section Tag Badge"
                value={content.tag || ''}
                onChange={v => setContentKey('tag', v)}
                placeholder="Overview"
              />
              <TextField
                label="Paragraph 1"
                value={content.paragraph1 || ''}
                onChange={v => setContentKey('paragraph1', v)}
                placeholder="Amrita Virtual Labs is a major initiative by Amrita Vishwa Vidyapeetham..."
                multiline
              />
              <TextField
                label="Paragraph 2"
                value={content.paragraph2 || ''}
                onChange={v => setContentKey('paragraph2', v)}
                placeholder="The platform provides students access to over 37 virtual labs and 340 experiments..."
                multiline
              />

              <SectionDivider label="Action Buttons" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField
                  label="Primary Button Label"
                  value={content.primaryBtnLabel || ''}
                  onChange={v => setContentKey('primaryBtnLabel', v)}
                  placeholder="Become a Partner"
                />
                <TextField
                  label="Primary Button Link URL"
                  value={content.primaryBtnHref || ''}
                  onChange={v => setContentKey('primaryBtnHref', v)}
                  placeholder="/nodal-centres/apply"
                />
                <TextField
                  label="Secondary Button Label"
                  value={content.secondaryBtnLabel || ''}
                  onChange={v => setContentKey('secondaryBtnLabel', v)}
                  placeholder="Contact Us"
                />
                <TextField
                  label="Secondary Button Link URL"
                  value={content.secondaryBtnHref || ''}
                  onChange={v => setContentKey('secondaryBtnHref', v)}
                  placeholder="/contact"
                />
              </div>

              <SectionDivider label="Overview Stat Cards (Right Side)" />
              <RepeatableList
                label="Stat Cards"
                items={
                  Array.isArray(content.stats) && content.stats.length > 0
                    ? content.stats
                    : [
                        { _id: 'proj-stat-1', n: '37', l: 'Total Labs' },
                        { _id: 'proj-stat-2', n: '340', l: 'Experiments' },
                        { _id: 'proj-stat-3', n: '2 Lakh+', l: 'Registered Users' },
                      ]
                }
                onChange={v => setContentKey('stats', v)}
                onAutoSave={v => handleAutoSave('stats', v)}
                fields={REPEATABLE_CONFIGS.project_overview.stats.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'project_timeline' && (
            <>
              <SectionDivider label="Timeline Entries" />
              <TextField label="Section Tag" value={content.tag || ''} onChange={v => setContentKey('tag', v)} placeholder="History" />
              <RepeatableList
                label="Timeline Items"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.project_timeline.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'project_objectives' && (
            <>
              <SectionDivider label="Mission Objectives" />
              <TextField label="Section Tag" value={content.tag || ''} onChange={v => setContentKey('tag', v)} placeholder="Mission" />
              <RepeatableList
                label="Objective Items"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.project_objectives.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── NODAL CENTRE INAUGURATIONS ───────────────────────── */}
          {section.sectionKey === 'nc_inaugurations' && (
            <>
              <SectionDivider label="Inauguration Events" />
              <TextField label="Section Tag" value={content.tag} onChange={v => setContentKey('tag', v)} placeholder="Events" />
              <RepeatableList
                label="Inaugurations"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.nc_inaugurations.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}



          {/* ── WORKSHOP INTRO ────────────────────────────── */}
          {section.sectionKey === 'workshop_intro' && (
            <>
              <SectionDivider label="Workshop Intro & Overview Content" />
              <TextField 
                label="Paragraph 1 (Intro)" 
                value={content.p1 !== undefined && content.p1 !== '' ? content.p1 : "Amrita Vishwa Vidyapeetham's VALUE project is running a series of workshops on Virtual Labs in Physical & Chemical Sciences, Biological Sciences, Mechanical Engineering and Computer Science. These workshops will offer an introduction to the innovative world of Virtual Laboratories for both physical and chemical sciences."} 
                onChange={v => setContentKey('p1', v)} 
                multiline 
                helperText="First introductory paragraph" 
              />
              <TextField 
                label="Paragraph 2 (Virtual Labs Detail)" 
                value={content.p2 !== undefined && content.p2 !== '' ? content.p2 : "Virtual Labs are a new immersive e-learning tool that provides a media-rich, interactive user interface that teachers can use to supplement their curriculum. These Virtual Labs are located on an open webpage that can be accessed by anyone through a web browser, on any Internet-connected computer in the world. A variety of laboratory experiments can be conducted virtually using animation, simulation or remotely triggered hardware. Laboratory experiments are modelled very close to real-life experiments and when used as a learning tool by students it allows them to learn the material more efficiently and can actually make doing the practical experiments easier."} 
                onChange={v => setContentKey('p2', v)} 
                multiline 
                helperText="Second paragraph explaining Virtual Labs platform" 
              />
              <TextField 
                label="Paragraph 3 (Opportunity & Hands-on)" 
                value={content.p3 !== undefined && content.p3 !== '' ? content.p3 : "The workshop offers a fantastic opportunity for all faculty members involved in the education of physics, chemistry, biological sciences, computer science and mechanical engineering to learn more about Virtual Labs. We will showcase our online laboratory experiments including a hands-on training session in using the Virtual Labs website."} 
                onChange={v => setContentKey('p3', v)} 
                multiline 
                helperText="Third paragraph explaining faculty opportunity & hands-on sessions" 
              />
              <TextField 
                label="Initiative / MoE Note" 
                value={content.initiativeText !== undefined && content.initiativeText !== '' ? content.initiativeText : "This project is an initiative of MoE (Ministry of Education) under National Mission on Education through ICT (NME-ICT). These experiments and labs are hosted for open access through www.vlab.co.in."} 
                onChange={v => setContentKey('initiativeText', v)} 
                multiline 
                helperText="Italic note at bottom of intro section" 
              />
              
              <SectionDivider label="Dynamic Custom Content Blocks, Headings & Links" />
              <p className="text-slate-400 text-xs -mt-2">
                💡 Add dynamic blocks below (Paragraph, Heading, Callout Note, or Link). If custom blocks are added below, they will be rendered in sequence on the Workshop page!
              </p>
              <RepeatableList
                label="Dynamic Content Blocks"
                items={content.customBlocks || []}
                onChange={v => setContentKey('customBlocks', v)}
                onAutoSave={v => handleAutoSave('customBlocks', v)}
                fields={REPEATABLE_CONFIGS.workshop_intro.blocks.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Intro Section Image" />
              <CloudinaryUploader
                label="Section Image (Displayed alongside text)"
                value={content.imageUrl || ''}
                onChange={v => setContentKey('imageUrl', v)}
              />
            </>
          )}

          {/* ── WORKSHOP FORUM ────────────────────────────── */}
          {section.sectionKey === 'workshop_forum' && (
            <>
              <SectionDivider label="Nodal Centre Forum Banner" />
              <TextField label="Paragraph 1" value={content.p1} onChange={v => setContentKey('p1', v)} multiline />
              <TextField label="Paragraph 2" value={content.p2} onChange={v => setContentKey('p2', v)} multiline />
              <div className="grid grid-cols-2 gap-4">
                <TextField label="Button Text" value={content.btnLabel} onChange={v => setContentKey('btnLabel', v)} placeholder="Learn more about Nodal Centres →" />
                <TextField label="Button Link" value={content.btnHref} onChange={v => setContentKey('btnHref', v)} placeholder="/nodal-centres" />
              </div>
            </>
          )}

          {/* ── WORKSHOP CTA ──────────────────────────────── */}
          {section.sectionKey === 'workshop_cta' && (
            <>
              <SectionDivider label="Host a Workshop Call-to-Action Banner" />
              <TextField label="Button Text" value={content.btnLabel} onChange={v => setContentKey('btnLabel', v)} placeholder="Submit a Request" />
            </>
          )}

          {/* ── FOOTER ─────────────────────────────────────── */}
          {section.sectionKey === 'footer' && (
            <>
              <SectionDivider label="Contact Information" />
              <TextField label="Contact Email" value={content.email} onChange={v => setContentKey('email', v)} placeholder="virtual_labs@am.amrita.edu" />
              <TextField label="Default Phone Number (Fallback)" value={content.phone} onChange={v => setContentKey('phone', v)} placeholder="+91 9446 007 135" />
              
              <SectionDivider label="Multiple Phone Numbers" />
              <RepeatableList
                label="Contact Phone Numbers"
                items={content.phoneNumbers || []}
                onChange={v => setContentKey('phoneNumbers', v)}
                onAutoSave={v => handleAutoSave('phoneNumbers', v)}
                fields={REPEATABLE_CONFIGS.footer.phoneNumbers.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <div className="mb-6">
                <label className="block text-[13px] font-semibold text-slate-300 mb-2">Office Address</label>
                <textarea
                  value={content.address || ''}
                  onChange={e => setContentKey('address', e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                  placeholder="Amrita Virtual Labs..."
                />
              </div>

              <SectionDivider label="Custom Contact Fields" />
              <RepeatableList
                label="Custom Contact Fields (Hours, Toll-Free, Fax)"
                items={content.customFields || []}
                onChange={v => setContentKey('customFields', v)}
                onAutoSave={v => handleAutoSave('customFields', v)}
                fields={REPEATABLE_CONFIGS.footer.customFields.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Social Media Links" />
              <p className="text-slate-400 text-xs -mt-2">
                Add, reorder, edit, or remove social media icons shown in the site footer.
              </p>
              <RepeatableList
                label="Social Media Links"
                items={content.socialLinks ?? DEFAULT_SOCIAL_LINKS}
                onChange={v => setContentKey('socialLinks', v)}
                onAutoSave={v => handleAutoSave('socialLinks', v)}
                fields={REPEATABLE_CONFIGS.footer.socialLinks.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Important Links" />
              <RepeatableList
                label="Links"
                items={content.importantLinks || []}
                onChange={v => setContentKey('importantLinks', v)}
                onAutoSave={v => handleAutoSave('importantLinks', v)}
                fields={REPEATABLE_CONFIGS.footer.importantLinks.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {/* ── NODAL CENTRES ───────────────────────────────── */}
          {section.sectionKey === 'nc_about' && (
            <>
              <SectionDivider label="About the Programme" />
              <TextField label="Section Tag" value={content.tag} onChange={v => setContentKey('tag', v)} placeholder="About the Programme" />

              <SectionDivider label="Programme Stats Cards" />
              <RepeatableList
                label="Stats List"
                items={content.stats || []}
                onChange={v => setContentKey('stats', v)}
                onAutoSave={v => handleAutoSave('stats', v)}
                fields={REPEATABLE_CONFIGS.nc_about.stats.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'nc_benefits' && (
            <>
              <SectionDivider label="Nodal Centre Benefits" />
              <RepeatableList
                label="Benefits List"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.nc_benefits.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'nc_list' && (
            <>
              <SectionDivider label="Registered Nodal Centres" />
              <RepeatableList
                label="Centres List"
                items={content.items || []}
                onChange={v => setContentKey('items', v)}
                onAutoSave={v => handleAutoSave('items', v)}
                fields={REPEATABLE_CONFIGS.nc_list.items.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'nc_unique_id' && (
            <>
              <SectionDivider label="Template Settings" />
              <TextField label="Section Tag" value={content.tag} onChange={v => setContentKey('tag', v)} placeholder="Access" />
              <TextField label="Instructions" value={content.instructions} onChange={v => setContentKey('instructions', v)} placeholder="Nodal coordinator can submit the list..." multiline />
              <TextField label="Template File URL" value={content.templateLink} onChange={v => setContentKey('templateLink', v)} placeholder="https://vlab.amrita.edu/userfiles/1/file/login_id_template.xlsx" />
              <TextField label="Template Button Label" value={content.templateLabel} onChange={v => setContentKey('templateLabel', v)} placeholder="Click Here To Download Login ID Template" />

              <SectionDivider label="Features" />
              <RepeatableList
                label="Features List"
                items={content.features || []}
                onChange={v => setContentKey('features', v)}
                onAutoSave={v => handleAutoSave('features', v)}
                fields={REPEATABLE_CONFIGS.nc_unique_id.features.fields}
                onConfirmRequest={setConfirmConfig}
              />
            </>
          )}

          {section.sectionKey === 'nc_apply' && (
            <>
              <SectionDivider label="Application Header & Criteria" />
              <TextField label="Section Tag" value={content.tag} onChange={v => setContentKey('tag', v)} placeholder="Application" />
              <TextField label="Eligibility Heading" value={content.eligibilityTitle} onChange={v => setContentKey('eligibilityTitle', v)} placeholder="Eligibility Criteria" />
              <RepeatableList
                label="Eligibility Criteria List"
                items={content.eligibilityItems || []}
                onChange={v => setContentKey('eligibilityItems', v)}
                onAutoSave={v => handleAutoSave('eligibilityItems', v)}
                fields={REPEATABLE_CONFIGS.nc_apply.eligibilityItems.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="How to Apply Steps" />
              <TextField label="Steps Heading" value={content.stepsTitle} onChange={v => setContentKey('stepsTitle', v)} placeholder="How to Apply" />
              <RepeatableList
                label="Steps List"
                items={content.steps || []}
                onChange={v => setContentKey('steps', v)}
                onAutoSave={v => handleAutoSave('steps', v)}
                fields={REPEATABLE_CONFIGS.nc_apply.steps.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Expression of Interest (EOI) Card" />
              <TextField label="EOI Card Title" value={content.eoiTitle} onChange={v => setContentKey('eoiTitle', v)} placeholder="Expression of Interest Form" />
              <TextField label="EOI Description" value={content.eoiDescription} onChange={v => setContentKey('eoiDescription', v)} placeholder="Download and fill the EOI form, then send it to virtual_labs@am.amrita.edu" multiline />
              <TextField label="Download Button Label" value={content.eoiButtonLabel} onChange={v => setContentKey('eoiButtonLabel', v)} placeholder="Download EOI Form" />
              <TextField label="EOI Form File / Link URL" value={content.eoiLink} onChange={v => setContentKey('eoiLink', v)} placeholder="/workshop_NodalCentre.pdf" />
            </>
          )}

          {section.sectionKey === 'nc_demo' && (
            <>
              <SectionDivider label="Free Online Demo Header & Highlights" />
              <TextField label="Section Tag" value={content.tag} onChange={v => setContentKey('tag', v)} placeholder="Demo Session" />
              <RepeatableList
                label="Feature Highlights List"
                items={content.highlights || []}
                onChange={v => setContentKey('highlights', v)}
                onAutoSave={v => handleAutoSave('highlights', v)}
                fields={REPEATABLE_CONFIGS.nc_demo.highlights.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Registration Form Content & Requirements" />
              <TextField label="Form Card Heading" value={content.formTitle} onChange={v => setContentKey('formTitle', v)} placeholder="Training Registration Form" />
              <TextField label="Availability Badge" value={content.availabilityBadge} onChange={v => setContentKey('availabilityBadge', v)} placeholder="Currently available only in India" />
              <TextField label="Training Info Paragraph" value={content.trainingInfo} onChange={v => setContentKey('trainingInfo', v)} placeholder="Virtual lab training will be conducted by Subject Matter Experts of Amrita Virtual Labs..." multiline />

              <TextField label="Online Requirements Heading" value={content.onlineReqTitle} onChange={v => setContentKey('onlineReqTitle', v)} placeholder="Online training requirements:" />
              <RepeatableList
                label="Online Training Requirements"
                items={content.onlineReqItems || []}
                onChange={v => setContentKey('onlineReqItems', v)}
                onAutoSave={v => handleAutoSave('onlineReqItems', v)}
                fields={REPEATABLE_CONFIGS.nc_demo.onlineReqItems.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <TextField label="Offline Requirements Heading" value={content.offlineReqTitle} onChange={v => setContentKey('offlineReqTitle', v)} placeholder="Offline training requirements:" />
              <RepeatableList
                label="Offline Training Requirements"
                items={content.offlineReqItems || []}
                onChange={v => setContentKey('offlineReqItems', v)}
                onAutoSave={v => handleAutoSave('offlineReqItems', v)}
                fields={REPEATABLE_CONFIGS.nc_demo.offlineReqItems.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Form Footer & Confirmation Message" />
              <TextField label="Disclaimer Text" value={content.formDisclaimer} onChange={v => setContentKey('formDisclaimer', v)} placeholder="By submitting, you express interest in becoming an official MoE (Ministry of Education) Nodal Centre." multiline />
              <TextField label="Submit Button Label" value={content.submitButtonLabel} onChange={v => setContentKey('submitButtonLabel', v)} placeholder="Submit Request" />
              <TextField label="Success Heading" value={content.successTitle} onChange={v => setContentKey('successTitle', v)} placeholder="Request Submitted!" />
              <TextField label="Success Message" value={content.successMessage} onChange={v => setContentKey('successMessage', v)} placeholder="Your application has been received. Our team will review your details and contact you shortly." multiline />

              <SectionDivider label="Training Registration Form Fields" />
              <TrainingFormFieldsBuilder
                questions={trainingQuestions}
                onChange={setTrainingQuestions}
                setConfirmConfig={setConfirmConfig}
                loading={trainingFormLoading}
              />

              <SectionDivider label="Contact Details" />
              <TextField label="Contact Email" value={content.contactEmail} onChange={v => setContentKey('contactEmail', v)} placeholder="virtual_labs@am.amrita.edu" />
              <TextField label="Contact Phone" value={content.contactPhone} onChange={v => setContentKey('contactPhone', v)} placeholder="+91 9446007135 / 0476 280 4528" />
            </>
          )}

          {/* ── TRAINING REGISTRATION FORM (formSchema) ────────────── */}
          {section.sectionKey === 'formSchema' && (
            <>
              <SectionDivider label="Form Info & Training Requirements" />
              <TextField
                label="Availability Badge"
                value={content.availabilityBadge}
                onChange={v => setContentKey('availabilityBadge', v)}
                placeholder="(Currently, the training programme is available only in India)"
              />
              <TextField
                label="Training Info Paragraph"
                value={content.trainingInfo}
                onChange={v => setContentKey('trainingInfo', v)}
                placeholder="Virtual lab training will be conducted by the Subject Matter Experts of Amrita Virtual Labs..."
                multiline
              />

              <TextField
                label="Online Requirements Heading"
                value={content.onlineReqTitle}
                onChange={v => setContentKey('onlineReqTitle', v)}
                placeholder="Requirements for online training:"
              />
              <RepeatableList
                label="Online Training Requirements"
                items={content.onlineReqItems || []}
                onChange={v => setContentKey('onlineReqItems', v)}
                onAutoSave={v => handleAutoSave('onlineReqItems', v)}
                fields={REPEATABLE_CONFIGS.nc_demo.onlineReqItems.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <TextField
                label="Offline Requirements Heading"
                value={content.offlineReqTitle}
                onChange={v => setContentKey('offlineReqTitle', v)}
                placeholder="Facilitating condition for offline training:"
              />
              <RepeatableList
                label="Offline Training Requirements"
                items={content.offlineReqItems || []}
                onChange={v => setContentKey('offlineReqItems', v)}
                onAutoSave={v => handleAutoSave('offlineReqItems', v)}
                fields={REPEATABLE_CONFIGS.nc_demo.offlineReqItems.fields}
                onConfirmRequest={setConfirmConfig}
              />

              <SectionDivider label="Form Footer & Confirmation Message" />
              <TextField
                label="Disclaimer Text"
                value={content.formDisclaimer}
                onChange={v => setContentKey('formDisclaimer', v)}
                placeholder="By submitting this form, you express interest in becoming an official MoE (Ministry of Education) Nodal Centre."
                multiline
              />
              <TextField
                label="Submit Button Label"
                value={content.submitButtonLabel}
                onChange={v => setContentKey('submitButtonLabel', v)}
                placeholder="Submit Request"
              />
              <TextField
                label="Success Heading"
                value={content.successTitle}
                onChange={v => setContentKey('successTitle', v)}
                placeholder="Request Submitted!"
              />
              <TextField
                label="Success Message"
                value={content.successMessage}
                onChange={v => setContentKey('successMessage', v)}
                placeholder="Your application to become a Nodal Centre has been received. Our team will review your details and contact you shortly."
                multiline
              />

              <SectionDivider label="Training Registration Form Fields" />
              <TrainingFormFieldsBuilder
                questions={content.questions || []}
                onChange={qs => setContentKey('questions', qs)}
                setConfirmConfig={setConfirmConfig}
              />
            </>
          )}

          {/* ── UNIVERSAL DYNAMIC CUSTOM CONTENT BLOCKS & EXTRA FIELDS (For All Sections) ────── */}
          <SectionDivider label="Universal Dynamic Custom Content Blocks & Extra Fields" />
          <div className="space-y-6 bg-slate-950/60 p-5 border border-white/10 rounded-2xl">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Plus className="w-4 h-4 text-blue-400" />
                <h4 className="text-sm font-bold text-white">Custom Content Blocks (Headings, Notes, Links, Images)</h4>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Add dynamic custom content blocks (Headings H2/H3, Callout Notes, Links/Buttons, Images) to this section. Any blocks added here will render live on the website!
              </p>
              <RepeatableList
                label="Custom Dynamic Content Blocks"
                items={content.customBlocks || []}
                onChange={v => setContentKey('customBlocks', v)}
                onAutoSave={v => handleAutoSave('customBlocks', v)}
                fields={UNIVERSAL_BLOCK_FIELDS}
                onConfirmRequest={setConfirmConfig}
              />
            </div>

            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <Plus className="w-4 h-4 text-purple-400" />
                <h4 className="text-sm font-bold text-white">Custom Extra Key-Value Fields</h4>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Create custom key-value pairs (e.g. Operating Hours, Support Helpline, Accreditation) for this section.
              </p>
              <RepeatableList
                label="Custom Fields"
                items={content.customFields || []}
                onChange={v => setContentKey('customFields', v)}
                onAutoSave={v => handleAutoSave('customFields', v)}
                fields={UNIVERSAL_CUSTOM_FIELDS}
                onConfirmRequest={setConfirmConfig}
              />
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-6 border-t border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={mutation.isPending}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 shadow-lg shadow-red-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {mutation.isPending ? 'Saving…' : 'Save Changes'}
          </button>
        </div>

        {mutation.isError && (
          <p className="text-red-400 text-xs text-center pb-3">Failed to save. Please try again.</p>
        )}
        
        {successMsg && (
          <div className="flex justify-center pb-3">
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2 text-sm text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {successMsg}
            </div>
          </div>
        )}
      </div>
        <ConfirmModal isOpen={!!confirmConfig} {...(confirmConfig || {})} onClose={() => setConfirmConfig(null)} />
      </div>
      <InsertLinkModal config={linkModalConfig} onClose={() => setLinkModalConfig(null)} />
    </LinkModalContext.Provider>
  );
}
