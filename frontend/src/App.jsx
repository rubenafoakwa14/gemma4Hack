import React, { useState } from "react";
import axios from "axios";
import { 
  FileText, 
  HelpCircle, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  BookOpen, 
  Sparkles,
  RefreshCw,
  GraduationCap,
  Layers,
  Award,
  ChevronRight,
  FileCheck
} from "lucide-react";

export default function App() {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("summarize");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Quiz interactive state
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
      setSelectedAnswers({});
      setShowResults(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a document before generating.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedAnswers({});
    setShowResults(false);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", mode);

    try {
      const response = await axios.post("http://127.0.0.1:8000/process-document", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.error) {
        setError(response.data.error);
      } else {
        setResult(response.data.result);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Could not connect to AI backend service.");
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (qIndex, optionIndex) => {
    if (showResults) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [qIndex]: optionIndex,
    }));
  };

  // Helper to format text bullet points nicely
  const renderFormattedSummary = (text) => {
    if (typeof text !== "string") return JSON.stringify(text, null, 2);
    
    const lines = text.split("\n").filter(line => line.trim() !== "");
    return (
      <div className="space-y-3">
        {lines.map((line, idx) => {
          const cleanLine = line.replace(/^[•\-\*\d\.]+\s*/, "");
          return (
            <div key={idx} className="flex items-start space-x-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-sm">
              <div className="mt-1 w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
              <p className="text-slate-700 text-sm sm:text-base leading-relaxed">{cleanLine}</p>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      
      {/* Top Navbar (Coursera Style) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-xl text-slate-900 tracking-tight">LearnPulse</span>
              <span className="ml-2 text-xs font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                Hackathon Edition
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-2 text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>AI Core: <strong className="text-slate-900">Gemma 4 (Vertex AI)</strong></span>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Upload & Setup Card (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Document Workspace</h2>
                <p className="text-xs text-slate-500 mt-1">Upload study materials to generate revision modules.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                
                {/* Mode Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Select Output Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setMode("summarize")}
                      className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md text-xs font-medium transition-all ${
                        mode === "summarize"
                          ? "bg-white text-blue-700 shadow-sm font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Summary</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode("mcq")}
                      className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-md text-xs font-medium transition-all ${
                        mode === "mcq"
                          ? "bg-white text-blue-700 shadow-sm font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>MCQ Quiz</span>
                    </button>
                  </div>
                </div>

                {/* File Dropzone */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Source PDF
                  </label>
                  <div className="relative border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-xl p-6 text-center bg-slate-50/50 transition-all cursor-pointer">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center space-y-2">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-medium text-slate-700 truncate max-w-[200px]">
                        {file ? file.name : "Click or drag PDF here"}
                      </p>
                      <span className="text-[10px] text-slate-400">PDF documents up to 20MB</span>
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={loading || !file}
                  className={`w-full py-3 px-4 rounded-lg font-semibold text-sm flex items-center justify-center space-x-2 transition-all shadow-sm ${
                    loading || !file
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20"
                  }`}
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Analyzing with Gemma 4...</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-4 h-4" />
                      <span>Generate {mode === "summarize" ? "Summary" : "Quiz"}</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Quick Specs Box for Hackathon Judges */}
            <div className="bg-slate-900 text-slate-300 rounded-xl p-5 text-xs space-y-3">
              <div className="flex items-center space-x-2 text-white font-semibold border-b border-slate-800 pb-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <span>Architectural Overview</span>
              </div>
              <div className="space-y-1.5 text-slate-400">
                <p>• <strong>Model:</strong> Google Gemma 4 via Vertex AI</p>
                <p>• <strong>Context:</strong> Extended context Window (256K)</p>
                <p>• <strong>Output:</strong> Structured JSON & Markdown</p>
              </div>
            </div>
          </div>

          {/* Right Column: Output & Quiz Display Area (8 cols) */}
          <div className="lg:col-span-8">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl mb-6 flex items-start space-x-3 text-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
                <div>
                  <strong className="font-semibold">Processing Error: </strong>
                  {error}
                </div>
              </div>
            )}

            {!result && !loading && (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                  <FileCheck className="w-6 h-6" />
                </div>
                <div className="max-w-sm mx-auto">
                  <h3 className="text-base font-bold text-slate-900">Ready for Document Analysis</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select a PDF on the left to extract revision summaries or practice quizzes powered by Gemma 4.
                  </p>
                </div>
              </div>
            )}

            {loading && (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-4">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                <p className="text-sm font-medium text-slate-700">Gemma 4 is reading and analyzing your document...</p>
              </div>
            )}

            {result && (
              <div className="space-y-6">
                
                {/* SUMMARY MODE DISPLAY */}
                {mode === "summarize" && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-5 h-5 text-blue-600" />
                        <h2 className="text-base font-bold text-slate-900">Executive Study Notes</h2>
                      </div>
                      <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                        Generated
                      </span>
                    </div>
                    <div className="p-6 bg-slate-50/50">
                      {renderFormattedSummary(result)}
                    </div>
                  </div>
                )}

                {/* MCQ QUIZ MODE DISPLAY */}
                {mode === "mcq" && Array.isArray(result) && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-6 p-6">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <div className="flex items-center space-x-2">
                        <Award className="w-5 h-5 text-blue-600" />
                        <h2 className="text-base font-bold text-slate-900">Interactive Knowledge Check</h2>
                      </div>
                      <span className="text-xs text-slate-500">{result.length} Questions</span>
                    </div>

                    <div className="space-y-6">
                      {result.map((q, qIdx) => {
                        const selectedOptIdx = selectedAnswers[qIdx];
                        const isCorrect =
                          showResults &&
                          selectedOptIdx !== undefined &&
                          q.options[selectedOptIdx]?.startsWith(q.answer);

                        return (
                          <div key={qIdx} className="bg-slate-50/80 border border-slate-200 p-5 rounded-xl space-y-4">
                            <p className="font-semibold text-slate-900 text-sm sm:text-base">
                              {qIdx + 1}. {q.question}
                            </p>

                            <div className="grid grid-cols-1 gap-2">
                              {q.options?.map((opt, optIdx) => {
                                const isSelected = selectedOptIdx === optIdx;
                                const isThisCorrectOption = opt.startsWith(q.answer);

                                let btnStyle = "bg-white border-slate-200 hover:border-slate-300 text-slate-700";
                                
                                if (isSelected) {
                                  btnStyle = "bg-blue-50 border-blue-500 text-blue-800 font-medium";
                                }

                                if (showResults) {
                                  if (isThisCorrectOption) {
                                    btnStyle = "bg-emerald-50 border-emerald-500 text-emerald-800 font-medium";
                                  } else if (isSelected && !isThisCorrectOption) {
                                    btnStyle = "bg-red-50 border-red-300 text-red-700";
                                  }
                                }

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    onClick={() => handleOptionSelect(qIdx, optIdx)}
                                    className={`w-full text-left p-3 rounded-lg border text-xs sm:text-sm transition-all flex items-center justify-between ${btnStyle}`}
                                  >
                                    <span>{opt}</span>
                                    {showResults && isThisCorrectOption && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 ml-2" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {showResults && (
                              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-100 text-xs text-blue-900">
                                <span className="font-bold">Explanation: </span>
                                {q.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {!showResults ? (
                      <button
                        type="button"
                        onClick={() => setShowResults(true)}
                        disabled={Object.keys(selectedAnswers).length === 0}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition-all disabled:bg-slate-200 disabled:text-slate-400"
                      >
                        Submit Answers & Grade
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAnswers({});
                          setShowResults(false);
                        }}
                        className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-all border border-slate-200"
                      >
                        Reset Quiz
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}