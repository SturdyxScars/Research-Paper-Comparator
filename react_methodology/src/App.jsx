// App.jsx
import React, { useState, useCallback, useEffect } from 'react';
import {
  Upload, FileText, ChevronRight, Download, Loader2, CheckCircle,
  XCircle, BarChart3, BookOpen, GitCompare, Eye, ChevronDown,
  ChevronUp, Layers, Database, Cpu, Target, Menu, X, Home,
  FileCheck, ArrowRight, Sparkles, Zap, TrendingUp
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

// Step Indicator Component
const StepIndicator = ({ currentStep, steps }) => {
  return (
    <div className="w-full py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <React.Fragment key={index}>
              <div className="flex flex-col items-center flex-1">
                <div className={`
                  relative flex items-center justify-center w-12 h-12 rounded-full
                  transition-all duration-300 transform
                  ${index < currentStep 
                    ? 'bg-green-500 scale-110' 
                    : index === currentStep 
                    ? 'bg-blue-600 scale-110 ring-4 ring-blue-200' 
                    : 'bg-slate-300'
                  }
                `}>
                  {index < currentStep ? (
                    <CheckCircle className="w-6 h-6 text-white" />
                  ) : (
                    <span className="text-white font-semibold">{index + 1}</span>
                  )}

                  {index === currentStep && (
                    <div className="absolute inset-0 rounded-full bg-blue-600 animate-ping opacity-25" />
                  )}
                </div>
                <span className={`
                  mt-2 text-sm font-medium transition-colors
                  ${index <= currentStep ? 'text-slate-900' : 'text-slate-500'}
                `}>
                  {step.label}
                </span>
                <span className="text-xs text-slate-500 mt-1">{step.desc}</span>
              </div>

              {index < steps.length - 1 && (
                <div className="flex-1 h-1 mx-4 relative" style={{ top: '-20px' }}>
                  <div className="h-full bg-slate-200 rounded" />
                  <div
                    className={`
                      absolute top-0 left-0 h-full rounded transition-all duration-500
                      ${index < currentStep ? 'bg-green-500' : 'bg-slate-200'}
                    `}
                    style={{ width: index < currentStep ? '100%' : '0%' }}
                  />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

// Sidebar Navigation
const Sidebar = ({ activeTab, setActiveTab, isOpen, setIsOpen }) => {
  const navItems = [
    { id: 'upload', label: 'Upload Papers', icon: Upload },
    { id: 'comparison', label: 'Comparison', icon: GitCompare },
    { id: 'details', label: 'Details', icon: BookOpen },
    { id: 'research-gap', label: 'Research Gap', icon: Sparkles },
    { id: 'export', label: 'Export', icon: Download },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-full bg-white border-r border-slate-200 
        transition-transform duration-300 z-40 w-64
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Paper AI</h2>
              <p className="text-xs text-slate-500">Methodology Analyzer</p>
            </div>
          </div>
        </div>

        <nav className="p-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2
                transition-all duration-200 group
                ${activeTab === item.id 
                  ? 'bg-blue-50 text-blue-600' 
                  : 'text-slate-600 hover:bg-slate-50'
                }
              `}
            >
              <item.icon className={`
                w-5 h-5 transition-transform group-hover:scale-110
                ${activeTab === item.id ? 'text-blue-600' : 'text-slate-400'}
              `} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200">
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-700 mb-2">
              💡 Pro Tip
            </p>
            <p className="text-xs text-slate-600">
              Upload 3-5 papers for the best comparison insights
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

// Paper Card Component
const PaperCard = ({ paper, index, onViewDetails, isSelected, onToggleSelect }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`
      bg-white rounded-xl shadow-md border-2 transition-all duration-300 overflow-hidden
      hover:shadow-xl hover:-translate-y-1
      ${isSelected ? 'border-blue-500 ring-4 ring-blue-100' : 'border-slate-200'}
    `}>
      {/* Card Header */}
      <div className="p-6 bg-gradient-to-br from-slate-50 to-white">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start gap-4 flex-1">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-slate-900 text-lg mb-1 line-clamp-2">
                {paper.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="px-2 py-1 bg-slate-100 rounded">Paper {index + 1}</span>
                <span>•</span>
                <span>{paper.methodology_info?.dataset?.name || 'Processing...'}</span>
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(paper)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Database className="w-3 h-3" />
              Dataset
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate">
              {paper.methodology_info?.dataset?.name || 'N/A'}
            </p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Cpu className="w-3 h-3" />
              Model
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate">
              {paper.methodology_info?.model?.architecture || 'N/A'}
            </p>
          </div>
        </div>
      </div>

      {/* Card Body - Expandable */}
      <div className={`
        px-6 transition-all duration-300 overflow-hidden
        ${isExpanded ? 'max-h-96 py-4' : 'max-h-0'}
      `}>
        {/* Techniques */}
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <Zap className="w-3 h-3" />
            Key Techniques
          </h4>
          <div className="flex flex-wrap gap-2">
            {paper.methodology_info?.model?.key_techniques?.map((tech, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 text-blue-700 rounded-full text-xs font-medium"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Metrics */}
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <Target className="w-3 h-3" />
            Evaluation Metrics
          </h4>
          <div className="flex flex-wrap gap-2">
            {paper.methodology_info?.evaluation?.metrics?.map((metric, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 text-green-700 rounded-full text-xs font-medium"
              >
                {metric}
              </span>
            ))}
          </div>
        </div>

        {/* Training Details */}
        {paper.methodology_info?.training?.optimizer !== 'Not specified' && (
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <TrendingUp className="w-3 h-3" />
              Training
            </h4>
            <p className="text-sm text-slate-600">
              Optimizer: <span className="font-medium">{paper.methodology_info.training.optimizer}</span>
            </p>
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-4 h-4" />
              Show Less
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              Show More
            </>
          )}
        </button>
        <button
          onClick={() => onViewDetails(paper)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          <Eye className="w-4 h-4" />
          View Details
        </button>
      </div>
    </div>
  );
};

// Skeleton Loading Component
const SkeletonLoader = () => {
  return (
    <div className="space-y-6 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-slate-200 rounded-lg" />
            <div className="flex-1">
              <div className="h-6 bg-slate-200 rounded w-3/4 mb-3" />
              <div className="h-4 bg-slate-200 rounded w-1/2 mb-4" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-16 bg-slate-200 rounded-lg" />
                <div className="h-16 bg-slate-200 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Enhanced Comparison Table
const ComparisonTable = ({ papers, selectedPapers }) => {
  const displayPapers = selectedPapers.length > 0 ? selectedPapers : papers;

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200">
      <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <GitCompare className="w-6 h-6" />
          Methodology Comparison Matrix
        </h2>
        <p className="text-blue-100 text-sm mt-1">
          Comparing {displayPapers.length} research papers
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b-2 border-slate-200">
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider sticky left-0 bg-slate-50">
                Paper
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Dataset
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4" />
                  Model Architecture
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Key Techniques
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Metrics
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Training
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {displayPapers.map((paper, index) => (
              <tr
                key={index}
                className="hover:bg-blue-50 transition-colors duration-150"
              >
                <td className="px-6 py-4 sticky left-0 bg-white hover:bg-blue-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-bold text-sm">{index + 1}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-sm line-clamp-2">
                        {paper.title}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div>
                    <p className="font-medium text-slate-900 text-sm mb-1">
                      {paper.methodology_info.dataset.name}
                    </p>
                    {paper.methodology_info.dataset.size !== 'Not specified' && (
                      <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                        {paper.methodology_info.dataset.size}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-slate-900 font-medium">
                    {paper.methodology_info.model.architecture}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-2 max-w-xs">
                    {paper.methodology_info.model.key_techniques.slice(0, 3).map((tech, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-3 py-1 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 text-blue-700 rounded-full text-xs font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                    {paper.methodology_info.model.key_techniques.length > 3 && (
                      <span className="inline-flex items-center px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                        +{paper.methodology_info.model.key_techniques.length - 3}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-2 max-w-xs">
                    {paper.methodology_info.evaluation.metrics.slice(0, 3).map((metric, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-3 py-1 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 text-green-700 rounded-full text-xs font-medium"
                      >
                        {metric}
                      </span>
                    ))}
                    {paper.methodology_info.evaluation.metrics.length > 3 && (
                      <span className="inline-flex items-center px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                        +{paper.methodology_info.evaluation.metrics.length - 3}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">Optimizer:</p>
                    <p className="text-sm font-medium text-slate-900">
                      {paper.methodology_info.training.optimizer}
                    </p>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const renderFormattedText = (text) => {
  if (!text) {
    return <p className="text-sm text-slate-500">No details available.</p>;
  }

  const blocks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);

  return blocks.map((block, blockIndex) => {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    const bulletLines = lines.filter((line) => /^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line));
    const isListBlock = bulletLines.length === lines.length && lines.length > 0;

    if (isListBlock) {
      return (
        <ul key={blockIndex} className="space-y-2 text-sm text-slate-700 list-disc pl-5">
          {lines.map((line, lineIndex) => (
            <li key={lineIndex}>
              {line.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '')}
            </li>
          ))}
        </ul>
      );
    }

    if (lines.length === 1 && lines[0].length < 90 && /[:)]$/.test(lines[0])) {
      return (
        <h4 key={blockIndex} className="text-sm font-semibold text-slate-900 tracking-tight">
          {lines[0]}
        </h4>
      );
    }

    return (
      <p key={blockIndex} className="text-sm text-slate-700 leading-7">
        {lines.join(' ')}
      </p>
    );
  });
};

// Collapsible Methodology Section
const CollapsibleMethodology = ({ paper }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-slate-900">{paper.title}</h3>
            <p className="text-sm text-slate-500">Click to view full methodology</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-slate-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400" />
        )}
      </button>

      <div className={`
        transition-all duration-300 overflow-hidden
        ${isOpen ? 'max-h-screen' : 'max-h-0'}
      `}>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
          <div className="prose prose-slate max-w-none">
            <div className="space-y-4">
              {renderFormattedText(paper.methodology_raw)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const [files, setFiles] = useState([]);
  const [jobId, setJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [results, setResults] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');
  const [selectedPapers, setSelectedPapers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState(null);

  const steps = [
    { label: 'Upload', desc: 'Add papers' },
    { label: 'Extract', desc: 'Processing' },
    { label: 'Compare', desc: 'Analysis' },
    { label: 'Results', desc: 'Complete' }
  ];

  const getCurrentStep = () => {
    if (!jobId) return 0;
    if (jobStatus?.status === 'uploading' || jobStatus?.status === 'processing') return 1;
    if (jobStatus?.status === 'comparing') return 2;
    if (jobStatus?.status === 'completed') return 3;
    return 0;
  };

  // Polling for job status
  useEffect(() => {
    if (!jobId || jobStatus?.status === 'completed' || jobStatus?.status === 'failed') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`);
        const data = await response.json();
        setJobStatus(data);

        if (data.status === 'completed') {
          const resultsResponse = await fetch(`${API_BASE_URL}/jobs/${jobId}/results`);
          const resultsData = await resultsResponse.json();
          setResults(resultsData);
          setActiveTab('comparison');
        }
      } catch (error) {
        console.error('Error fetching job status:', error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId, jobStatus?.status]);

  const handleFileSelect = (event) => {
    const selectedFiles = Array.from(event.target.files);
    setFiles(selectedFiles);
  };

  const handleDrop = useCallback((event) => {
    event.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(event.dataTransfer.files).filter(
      file => file.type === 'application/pdf'
    );
    setFiles(droppedFiles);
  }, []);

  const handleDragOver = useCallback((event) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleUpload = async () => {
    if (files.length < 2) {
      alert('Please upload at least 2 papers to compare');
      return;
    }

    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      setJobId(data.job_id);
      setJobStatus({ status: 'uploading', progress: 0 });
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('Error uploading files. Please try again.');
    }
  };

  const handleExport = async (format) => {
    try {
      const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/export?format=${format}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `comparison.${format}`;
      a.click();
    } catch (error) {
      console.error('Error exporting results:', error);
    }
  };

  const resetState = () => {
    setFiles([]);
    setJobId(null);
    setJobStatus(null);
    setResults(null);
    setActiveTab('upload');
    setSelectedPapers([]);
  };

  const togglePaperSelection = (paper) => {
    setSelectedPapers(prev => {
      const isSelected = prev.find(p => p.title === paper.title);
      if (isSelected) {
        return prev.filter(p => p.title !== paper.title);
      } else {
        return [...prev, paper];
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      <div className="lg:ml-64 min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Research Paper Methodology Comparator
                </h1>
                <p className="text-slate-600 mt-2 text-sm">
                  AI-powered analysis for academic research • Upload, Compare, Analyze
                </p>
              </div>
              {results && (
                <button
                  onClick={resetState}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium flex items-center gap-2"
                >
                  <ArrowRight className="w-4 h-4" />
                  New Analysis
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
          {/* Step Indicator */}
          {jobId && <StepIndicator currentStep={getCurrentStep()} steps={steps} />}

          {/* Upload Section */}
          {activeTab === 'upload' && !jobId && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
                <div
                  className={`
                    border-2 border-dashed rounded-xl p-16 text-center 
                    transition-all duration-300 transform
                    ${isDragging
                      ? 'border-blue-500 bg-blue-50 scale-105' 
                      : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                    }
                  `}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                >
                  <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center">
                    <Upload className="w-10 h-10 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">
                    Drop your research papers here
                  </h3>
                  <p className="text-slate-600 mb-6 max-w-md mx-auto">
                    Upload PDF papers to analyze and compare their methodologies using AI
                  </p>
                  <label className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-xl cursor-pointer transition-all duration-200 font-medium text-lg">
                    <FileText className="mr-3 h-5 w-5" />
                    Browse Files
                    <input
                      type="file"
                      multiple
                      accept=".pdf"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-slate-500 mt-4">
                    Supports PDF format • Max 50MB per file
                  </p>
                </div>

                {files.length > 0 && (
                  <div className="mt-8 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900">
                        Selected Papers ({files.length})
                      </h3>
                      <span className="text-sm text-slate-500">
                        {(files.reduce((acc, f) => acc + f.size, 0) / 1024 / 1024).toFixed(2)} MB total
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {files.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200 transform transition-all hover:scale-105"
                        >
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {file.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={handleUpload}
                      className="w-full flex items-center justify-center px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-xl transition-all duration-200 font-bold text-lg"
                    >
                      <Sparkles className="mr-3 h-6 w-6" />
                      Start AI Analysis
                      <ChevronRight className="ml-3 h-6 w-6" />
                    </button>
                  </div>
                )}
              </div>

              {/* Feature Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { icon: Zap, title: 'Lightning Fast', desc: 'Process papers in seconds with AI' },
                  { icon: GitCompare, title: 'Smart Comparison', desc: 'Side-by-side methodology analysis' },
                  { icon: Download, title: 'Export Ready', desc: 'Download in multiple formats' },
                ].map((feature, i) => (
                  <div key={i} className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-slate-900 mb-2">{feature.title}</h4>
                    <p className="text-sm text-slate-600">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Processing Status */}
          {jobStatus && jobStatus.status !== 'completed' && (
            <div className="bg-white rounded-2xl shadow-xl p-12 border border-slate-200">
              <div className="text-center max-w-2xl mx-auto">
                <div className="relative inline-flex mb-8">
                  <Loader2 className="w-20 h-20 text-blue-600 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 bg-blue-100 rounded-full animate-pulse" />
                  </div>
                </div>

                <h2 className="text-3xl font-bold text-slate-900 mb-3">
                  {jobStatus.status === 'uploading' && '📤 Uploading papers...'}
                  {jobStatus.status === 'processing' && '🔍 Extracting methodologies...'}
                  {jobStatus.status === 'comparing' && '🧠 Generating insights...'}
                </h2>

                {jobStatus.current_paper && (
                  <p className="text-slate-600 mb-6 text-lg">
                    Analyzing: <span className="font-semibold">{jobStatus.current_paper}</span>
                  </p>
                )}

                <div className="relative">
                  <div className="bg-slate-200 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-purple-600 h-full transition-all duration-500 rounded-full"
                      style={{ width: `${jobStatus.progress}%` }}
                    >
                      <div className="h-full w-full bg-white/20 animate-pulse" />
                    </div>
                  </div>
                  <p className="text-sm font-bold text-slate-700 mt-3">
                    {jobStatus.progress}% complete
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Results Section */}
          {results && activeTab === 'comparison' && (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { label: 'Papers Analyzed', value: results.papers.length, icon: FileCheck, color: 'blue' },
                  { label: 'Methodologies', value: results.papers.length, icon: Layers, color: 'purple' },
                  { label: 'Data Points', value: results.papers.length * 4, icon: Database, color: 'green' },
                  { label: 'Ready to Export', value: '✓', icon: Download, color: 'orange' },
                ].map((stat, i) => (
                  <div key={i} className={`bg-white rounded-xl p-6 border-2 border-${stat.color}-200 shadow-md hover:shadow-lg transition-shadow`}>
                    <div className="flex items-center justify-between mb-2">
                      <stat.icon className={`w-8 h-8 text-${stat.color}-600`} />
                      <span className={`text-3xl font-bold text-${stat.color}-600`}>{stat.value}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-600">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Paper Selection */}
              {selectedPapers.length > 0 && (
                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                      <span className="font-semibold text-blue-900">
                        {selectedPapers.length} papers selected for detailed comparison
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedPapers([])}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>
              )}

              {/* Paper Cards Grid */}
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                  <FileText className="w-7 h-7 text-blue-600" />
                  Analyzed Papers
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {results.papers.map((paper, index) => (
                    <PaperCard
                      key={index}
                      paper={paper}
                      index={index}
                      onViewDetails={setSelectedPaper}
                      isSelected={selectedPapers.some(p => p.title === paper.title)}
                      onToggleSelect={togglePaperSelection}
                    />
                  ))}
                </div>
              </div>

              {/* Comparison Table */}
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                  <BarChart3 className="w-7 h-7 text-purple-600" />
                  Detailed Comparison
                </h2>
                {results.research_gap_survey && (
                  <div className="mb-4 flex justify-end">
                    <button
                      onClick={() => setActiveTab('research-gap')}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                    >
                      <Sparkles className="w-4 h-4" />
                      View Research Gap Survey
                    </button>
                  </div>
                )}
                <ComparisonTable papers={results.papers} selectedPapers={selectedPapers} />
              </div>
            </div>
          )}

          {/* Details Tab */}
          {results && activeTab === 'details' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-md">
                <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                  <BookOpen className="w-7 h-7 text-blue-600" />
                  Full Methodology Details
                </h2>
                <div className="space-y-4">
                  {results.papers.map((paper, index) => (
                    <CollapsibleMethodology key={index} paper={paper} />
                  ))}
                </div>
              </div>

              {/* AI Comparison Analysis */}
              {results.comparison && (
                <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-8 border-2 border-blue-200 shadow-lg">
                  <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                    <Sparkles className="w-7 h-7 text-purple-600" />
                    AI-Generated Analysis
                  </h2>
                  <div className="prose prose-slate max-w-none">
                    <div className="bg-white rounded-lg p-6 shadow-sm">
                      <div className="space-y-4">
                        {renderFormattedText(results.comparison)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {results && activeTab === 'research-gap' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl p-8 border-2 border-purple-200 shadow-lg">
                <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                  <Sparkles className="w-7 h-7 text-purple-600" />
                  Research Gap Survey
                </h2>
                <div className="prose prose-slate max-w-none">
                  <div className="bg-white rounded-lg p-6 shadow-sm">
                    <div className="space-y-4">
                      {renderFormattedText(results.research_gap_survey || 'Research gap survey not available.')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Export Tab */}
          {results && activeTab === 'export' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
                <h2 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
                  <Download className="w-8 h-8 text-blue-600" />
                  Export Your Analysis
                </h2>
                <p className="text-slate-600 mb-8">
                  Download the comparison results in your preferred format
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      format: 'markdown',
                      title: 'Markdown',
                      desc: 'Perfect for documentation and GitHub',
                      icon: FileText,
                      color: 'blue'
                    },
                    {
                      format: 'csv',
                      title: 'CSV',
                      desc: 'Open in Excel or Google Sheets',
                      icon: BarChart3,
                      color: 'green'
                    },,
                    {
                      format: 'json',
                      title: 'JSON',
                      desc: 'For developers and data processing',
                      icon: Layers,
                      color: 'purple'
                    },
                  ].map((exportOption) => (
                    <button
                      key={exportOption.format}
                      onClick={() => handleExport(exportOption.format)}
                      className={`
                        group p-8 bg-gradient-to-br from-${exportOption.color}-50 to-${exportOption.color}-100 
                        border-2 border-${exportOption.color}-200 rounded-2xl 
                        hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2
                      `}
                    >
                      <div className={`w-16 h-16 mx-auto mb-4 bg-${exportOption.color}-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <exportOption.icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">
                        {exportOption.title}
                      </h3>
                      <p className="text-sm text-slate-600 mb-4">
                        {exportOption.desc}
                      </p>
                      <div className={`flex items-center justify-center gap-2 text-${exportOption.color}-600 font-semibold`}>
                        <Download className="w-5 h-5" />
                        <span>Download .{exportOption.format}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
