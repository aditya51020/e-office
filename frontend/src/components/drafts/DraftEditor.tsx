import React, { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import Button from '../ui/Button';
import { Save, CheckCircle, ArrowLeft } from 'lucide-react';

interface DraftEditorProps {
  initialContent: string;
  title: string;
  onSave: (content: string) => void;
  onFinalize: () => void;
  onBack: () => void;
  isSaving?: boolean;
  isFinalizing?: boolean;
  readOnly?: boolean;
}

const DraftEditor: React.FC<DraftEditorProps> = ({
  initialContent,
  title,
  onSave,
  onFinalize,
  onBack,
  isSaving = false,
  isFinalizing = false,
  readOnly = false,
}) => {
  const [content, setContent] = useState(initialContent);

  const modules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ align: [] }],
      ['link', 'clean'],
    ],
  };

  const formats = [
    'header',
    'bold',
    'italic',
    'underline',
    'strike',
    'list',
    'bullet',
    'align',
    'link',
  ];

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-xl shadow-slate-200/50 animate-in fade-in zoom-in duration-300">
      {/* Editor Header */}
      <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="w-5 h-5 text-slate-400" />
          </Button>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">{title}</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Digital Drafting Workspace</p>
          </div>
        </div>
        
        {!readOnly && (
          <div className="flex items-center gap-3">
            <Button 
              variant="secondary" 
              size="sm" 
              icon={Save} 
              onClick={() => onSave(content)}
              loading={isSaving}
            >
              Save Draft
            </Button>
            <Button 
              variant="primary" 
              size="sm" 
              icon={CheckCircle} 
              onClick={onFinalize}
              loading={isFinalizing}
              className="bg-[#714B67] hover:bg-[#5C3D54] shadow-lg shadow-[#714B67]/20"
            >
              Finalize Document
            </Button>
          </div>
        )}
      </div>

      {/* Quill Editor */}
      <div className="flex-grow overflow-y-auto">
        <ReactQuill
          theme="snow"
          value={content}
          onChange={setContent}
          modules={modules}
          formats={formats}
          readOnly={readOnly}
          className="h-full prose max-w-none"
        />
      </div>

      <style>{`
        .ql-toolbar {
          border: none !important;
          border-bottom: 1px solid #f1f5f9 !important;
          padding: 1rem 1.5rem !important;
          background: #f8fafc !important;
        }
        .ql-container {
          border: none !important;
          font-family: inherit !important;
          font-size: 1rem !important;
        }
        .ql-editor {
          padding: 2.5rem 3rem !important;
          min-height: 500px !important;
          color: #334155 !important;
          line-height: 1.8 !important;
        }
        .ql-editor p {
          margin-bottom: 1.5rem !important;
        }
        .ql-editor h1, .ql-editor h2, .ql-editor h3 {
          font-weight: 800 !important;
          color: #0f172a !important;
          margin-top: 2rem !important;
          margin-bottom: 1rem !important;
        }
        .prose a {
          color: #714B67 !important;
          text-decoration: underline !important;
          font-weight: 600 !important;
        }
      `}</style>
    </div>
  );
};

export default DraftEditor;
