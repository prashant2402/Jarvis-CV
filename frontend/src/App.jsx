import { Calendar, ChevronDown, ChevronUp, Copy, ExternalLink, FileText, MessageSquare, Minus, Send, Sparkles, TrendingUp } from "lucide-react";
import React, { useEffect, useState } from "react";

function BotMessage({ text }) {
  const [expanded, setExpanded] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="relative bg-gradient-to-br from-gray-100 to-gray-200 text-gray-800 rounded-2xl p-4 text-sm max-w-md shadow-md">
      <div className={expanded ? "" : "max-h-40 overflow-y-auto"}>
        <div className="prose prose-sm">{text}</div>
      </div>

      <div className="flex justify-end mt-3 space-x-3 text-xs text-gray-600">
        <button
          className="flex items-center gap-1 hover:text-blue-600 transition-colors"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {expanded ? "Show less" : "Show more"}
        </button>
        <button
          className="flex items-center gap-1 hover:text-blue-600 transition-colors"
          onClick={copyToClipboard}
        >
          <Copy size={14} />
          Copy
        </button>
      </div>
    </div>
  );
}

function JobDashboard() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobs, setSelectedJobs] = useState(new Set());

  const fetchJobs = () => {
    fetch("http://localhost:8000/jobs")
      .then((res) => res.json())
      .then((data) => setJobs(data.jobs || []));
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedJobs(new Set(jobs.map(job => job.id)));
    } else {
      setSelectedJobs(new Set());
    }
  };

  const handleSelectJob = (jobId, checked) => {
    const newSelected = new Set(selectedJobs);
    if (checked) {
      newSelected.add(jobId);
    } else {
      newSelected.delete(jobId);
    }
    setSelectedJobs(newSelected);
  };

  const handleDelete = () => {
    if (selectedJobs.size === 0) return;
    fetch("http://localhost:8000/delete-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_ids: Array.from(selectedJobs) }),
    })
      .then(() => {
        setSelectedJobs(new Set());
        fetchJobs();
      })
      .catch((err) => console.error("Delete failed", err));
  };

  return (
    <div className="bg-white shadow-2xl rounded-3xl p-8 backdrop-blur-lg bg-opacity-95">
      <div className="flex items-center gap-3 mb-6">
        <img src="/job_post.jpg" alt="Job Dashboard" className="w-16 h-16 rounded-2xl shadow-lg object-cover" />
        <h2 className="text-3xl font-bold text-gray-800">Job Dashboard</h2>
      </div>

      {selectedJobs.size > 0 && (
        <div className="mb-4">
          <button
            onClick={handleDelete}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Delete Selected ({selectedJobs.size})
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-lg">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="p-4 text-left font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={selectedJobs.size === jobs.length && jobs.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th className="p-4 text-left font-semibold text-gray-700">Job Description</th>
              <th className="p-4 text-left font-semibold text-gray-700">Link</th>
              <th className="p-4 text-left font-semibold text-gray-700">Uploaded</th>
              <th className="p-4 text-left font-semibold text-gray-700">Match</th>
              <th className="p-4 text-left font-semibold text-gray-700">AI Insights</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job, idx) => {
              const truncatedDesc = job.description.length > 100 ? `${job.description.slice(0, 100)}...` : job.description;
              const truncatedInsights = job.ai_insights ? (job.ai_insights.length > 100 ? `${job.ai_insights.slice(0, 100)}...` : job.ai_insights) : "Analyzing...";
              return (
                <tr key={job.id} className={`border-t transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50`}>
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={selectedJobs.has(job.id)}
                      onChange={(e) => handleSelectJob(job.id, e.target.checked)}
                    />
                  </td>
                  <td className="p-4 text-gray-700">
                    <div title={job.description} className="max-w-xs">
                      {truncatedDesc}
                    </div>
                  </td>
                  <td className="p-4">
                    {job.link ? (
                      <a
                        href={job.link}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                      >
                        <ExternalLink size={14} />
                        View
                      </a>
                    ) : (
                      <span className="text-gray-400">No link</span>
                    )}
                  </td>
                  <td className="p-4 text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar size={14} />
                      {new Date(job.uploaded_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4">
                    {job.match_score !== null ? (
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-3 py-1.5 rounded-full font-semibold text-xs shadow-sm ${
                            job.match_score >= 75
                              ? "bg-gradient-to-r from-green-100 to-green-200 text-green-800"
                              : job.match_score >= 50
                              ? "bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800"
                              : "bg-gradient-to-r from-red-100 to-red-200 text-red-800"
                          }`}
                        >
                          {job.match_score.toFixed(1)}%
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400">N/A</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div title={job.ai_insights} className="max-w-sm text-gray-600">
                      {truncatedInsights}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AssistantUI() {
  const [jobDesc, setJobDesc] = useState("");
  const [jobLink, setJobLink] = useState("");
  const [loadingJob, setLoadingJob] = useState(false);
  const [toast, setToast] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const [loadingCV, setLoadingCV] = useState(false);
  const [cvUploaded, setCvUploaded] = useState(false);

  const uploadJobDesc = async () => {
    if (!jobDesc) return;
    setLoadingJob(true);

    try {
      const payload = {
        job_description: jobDesc,
        job_link: jobLink || null,
      };

      const res = await fetch("http://localhost:8000/upload-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Upload failed");

      setJobDesc("");
      setJobLink("");
      setToast({ type: "success", msg: "Job uploaded successfully ✅" });
    } catch (error) {
      console.error("Error uploading job:", error);
      setToast({ type: "error", msg: "Failed to upload job ❌" });
    } finally {
      setLoadingJob(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const uploadCV = async () => {
    setLoadingCV(true);
    const formData = new FormData();
    formData.append("file", cvFile);
    try {
      const res = await fetch("http://localhost:8000/upload-cv", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      setToast({ type: "success", msg: "CV uploaded successfully ✅" });
      setCvUploaded(true);
    } catch (error) {
      console.error("Error uploading CV:", error);
      setToast({ type: "error", msg: "Failed to upload CV ❌" });
    } finally {
      setCvFile(null);
      setLoadingCV(false);
    }
  };

  return (
    <>
      {toast && (
        <div
          className={`fixed top-6 right-6 px-6 py-3 rounded-2xl shadow-2xl text-white z-50 transition-all duration-300 transform ${
            toast.type === "success" ? "bg-gradient-to-r from-green-500 to-green-600" : "bg-gradient-to-r from-red-500 to-red-600"
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles size={18} />
            {toast.msg}
          </div>
        </div>
      )}

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 flex items-center justify-center p-6">
        <div className="bg-white shadow-2xl rounded-3xl p-8 max-w-2xl w-full backdrop-blur-lg bg-opacity-95">
          <div className="flex items-center gap-4 mb-8">
            <img src="/jarviscv.jpg" alt="Jarvis CV" className="w-20 h-20 rounded-2xl shadow-lg object-cover" />
            <div>
              <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">Jarvis CV</h2>
              <p className="text-gray-500 text-sm">Your AI Career Assistant</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
              <label className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                <FileText size={18} className="text-blue-600" />
                Paste Job Description
              </label>
              <textarea
                className="w-full p-4 border-2 border-gray-200 rounded-xl mb-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none resize-none"
                placeholder="Paste the job description here..."
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                rows={5}
              />

              <label className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                <ExternalLink size={18} className="text-blue-600" />
                Job Link (optional)
              </label>
              <input
                type="url"
                className="w-full p-4 border-2 border-gray-200 rounded-xl mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="https://..."
                value={jobLink}
                onChange={(e) => setJobLink(e.target.value)}
              />

              <button
                className={`w-full px-6 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                  jobDesc && !loadingJob
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg hover:shadow-xl"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
                onClick={uploadJobDesc}
                disabled={!jobDesc || loadingJob}
              >
                {loadingJob ? "Uploading..." : "Upload Job"}
              </button>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
              <label className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                <img src="/upload_cv.jpg" alt="Upload CV" className="w-8 h-8 rounded-lg object-cover" />
                Upload Your CV
                {cvUploaded && <span className="text-green-600 text-sm flex items-center gap-1">✅ Uploaded</span>}
              </label>
              <input
                type="file"
                onChange={(e) => setCvFile(e.target.files[0])}
                className="mb-3 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-green-100 file:text-green-700 file:font-semibold hover:file:bg-green-200 transition-all"
              />
              <button
                className={`w-full px-6 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                  cvFile && !loadingCV
                    ? "bg-gradient-to-r from-green-600 to-green-700 text-white shadow-lg hover:shadow-xl"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
                onClick={uploadCV}
                disabled={!cvFile || loadingCV}
              >
                {loadingCV ? "Uploading..." : "Upload CV"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("assistant");
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const [isChatMinimized, setIsChatMinimized] = useState(true);
  const [isChatExpanded, setIsChatExpanded] = useState(false);

  const footerLines = [
    "Powered by caffeine and embeddings ☕🤖",
    "Jarvis at your service — tailoring CVs faster than Tony Stark tailors suits 🦾",
    "May your CV always pass the ATS gods 🙏💻",
    "Your CV's wingman since 2025 🕴️",
    "Built with FAISS, fast, and a little bit sassy ⚡"
  ];

  const randomFooter = footerLines[Math.floor(Math.random() * footerLines.length)];

  const sendMessage = async () => {
    setMessages((prev) => [...prev, { role: "user", text: chatInput }]);
    const query = chatInput;
    setChatInput("");
    setLoadingChat(true);

    try {
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const reader = response.body.getReader();
      let botMsg = "";
      const decoder = new TextDecoder();

      setMessages((prev) => [...prev, { role: "bot", text: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        botMsg += decoder.decode(value);

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "bot", text: botMsg };
          return updated;
        });
      }
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setLoadingChat(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center p-6">
      <div className="flex space-x-4 mb-8 bg-white bg-opacity-10 backdrop-blur-md p-2 rounded-2xl shadow-2xl">
        <button
          onClick={() => setActiveTab("assistant")}
          className={`px-8 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
            activeTab === "assistant"
              ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg"
              : "bg-white bg-opacity-20 text-white hover:bg-opacity-30"
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles size={18} />
            Assistant
          </div>
        </button>
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`px-8 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
            activeTab === "dashboard"
              ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg"
              : "bg-white bg-opacity-20 text-white hover:bg-opacity-30"
          }`}
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={18} />
            Dashboard
          </div>
        </button>
      </div>

      <div className="w-full max-w-6xl">
        {activeTab === "assistant" && <AssistantUI />}
        {activeTab === "dashboard" && <JobDashboard />}
      </div>

      {/* Chat UI - persists across tabs */}
      {!isChatMinimized && (
        <div className={`fixed ${isChatExpanded ? 'inset-4' : 'bottom-6 right-6 w-96 h-[500px]'} bg-white shadow-2xl rounded-3xl border border-gray-200 flex flex-col z-50 overflow-hidden transition-all duration-300`}>
          <div className="flex justify-between items-center p-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-3xl">
            <div className="flex items-center gap-2">
              <img src="/jarvis.jpg" alt="Jarvis" className="w-8 h-8 rounded-full object-cover border-2 border-white" />
              <span className="font-semibold">Chat with Jarvis</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  if (window.confirm('Start a new conversation? Current chat will be cleared.')) {
                    setMessages([]);
                    setChatInput("");
                  }
                }}
                className="hover:bg-blue-500 rounded-full p-1 transition-colors"
                title="New Chat"
              >
                <Sparkles size={20} />
              </button>
              <button 
                onClick={() => setIsChatExpanded(!isChatExpanded)} 
                className="hover:bg-blue-500 rounded-full p-1 transition-colors"
                title={isChatExpanded ? "Restore" : "Maximize"}
              >
                {isChatExpanded ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
              </button>
              <button onClick={() => setIsChatMinimized(true)} className="hover:bg-blue-500 rounded-full p-1 transition-colors" title="Minimize">
                <Minus size={20} />
              </button>
            </div>
          </div>
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gradient-to-br from-gray-50 to-blue-50">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "user" ? (
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-2xl text-sm max-w-md shadow-md">
                    {m.text}
                  </div>
                ) : (
                  <BotMessage text={m.text} />
                )}
              </div>
            ))}
            {loadingChat && (
              <div className="text-gray-500 text-sm italic flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                Jarvis is thinking...
              </div>
            )}
          </div>
          <div className="flex p-4 border-t bg-white">
            <input
              className="flex-grow border-2 border-gray-200 rounded-xl p-3 mr-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="Ask Jarvis about your CV..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && chatInput && !loadingChat && sendMessage()}
            />
            <button
              className={`px-5 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                chatInput && !loadingChat
                  ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
              onClick={sendMessage}
              disabled={!chatInput || loadingChat}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}

      {isChatMinimized && (
        <button
          onClick={() => setIsChatMinimized(false)}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-full shadow-2xl hover:shadow-3xl transform hover:scale-110 transition-all z-50 flex items-center gap-2"
        >
          <MessageSquare size={20} />
          Chat with Jarvis
        </button>
      )}

      <footer className="mt-8 text-center text-gray-400 text-sm opacity-80">
        {randomFooter}
      </footer>
    </div>
  );
}