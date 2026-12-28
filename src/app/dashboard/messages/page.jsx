'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getStoredAuth } from '@/lib/auth-client';
import toast from 'react-hot-toast';

export default function MessagesPage() {
  const [role, setRole] = useState('student');
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [message, setMessage] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(true);

  const loadThread = useCallback(async (app) => {
    setSelected(app);
    try {
      const res = await api.getApplicationMessages(app._id);
      setMessages(res.data || []);
      setSchedule(res.schedule || null);
    } catch (err) { toast.error(err.message || 'Could not load conversation'); }
  }, []);

  useEffect(() => {
    const currentRole = getStoredAuth()?.user?.role || 'student';
    setRole(currentRole);
    (currentRole === 'tutor' ? api.getTutorApplicants() : api.getMyApplications())
      .then((res) => setItems((res.data || []).filter((app) => app.status === 'accepted')))
      .catch((err) => toast.error(err.message || 'Could not load accepted applications'))
      .finally(() => setLoading(false));
  }, []);

  const send = async (event) => {
    event.preventDefault();
    if (!message.trim() || !selected) return;
    try {
      const res = await api.sendApplicationMessage(selected._id, message.trim());
      setMessages((old) => [...old, res.data]);
      setMessage('');
    } catch (err) { toast.error(err.message || 'Message could not be sent'); }
  };

  const saveSchedule = async (event) => {
    event.preventDefault();
    try {
      const res = await api.scheduleApplicationClass(selected._id, { date, time, details });
      setSchedule(res.data);
      toast.success('Class schedule saved');
    } catch (err) { toast.error(err.message || 'Could not save schedule'); }
  };

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-extrabold text-slate-900">Messages & Class Schedule</h1><p className="text-sm text-slate-500 mt-1">Chat with accepted tuition partners and keep the next class time handy.</p></div>
    {loading ? <div className="p-8 bg-white rounded-2xl animate-pulse">Loading conversations…</div> : items.length === 0 ? <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">Accepted applications will appear here.</div> : <div className="grid lg:grid-cols-[280px_1fr] gap-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2 h-fit">{items.map((app) => <button key={app._id} onClick={() => loadThread(app)} className={`w-full text-left p-3 rounded-xl border ${selected?._id === app._id ? 'bg-emerald-50 border-emerald-300' : 'border-transparent hover:bg-slate-50'}`}><span className="block font-bold text-slate-800 text-sm">{app.tuitionTitle}</span><span className="text-xs text-slate-500">{role === 'tutor' ? app.studentName : app.tutorEmail}</span></button>)}</div>
      {selected ? <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="p-4 border-b"><h2 className="font-bold">{selected.tuitionTitle}</h2><p className="text-xs text-slate-500">{role === 'tutor' ? selected.studentName : selected.tutorEmail}</p></div>
        <div className="p-4 space-y-3 min-h-48 max-h-80 overflow-y-auto bg-slate-50">{messages.length ? messages.map((item, index) => <div key={`${item.sentAt}-${index}`} className={`max-w-[85%] p-3 rounded-xl text-sm ${item.senderEmail === getStoredAuth()?.user?.email ? 'ml-auto bg-emerald-100 text-emerald-950' : 'bg-white border text-slate-700'}`}><p>{item.message}</p><span className="text-[10px] opacity-60">{item.senderName} · {new Date(item.sentAt).toLocaleString()}</span></div>) : <p className="text-sm text-slate-400 text-center py-10">No messages yet. Start the conversation.</p>}</div>
        <form onSubmit={send} className="p-4 flex gap-2 border-b"><input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} placeholder="Write a message…" className="flex-1 min-w-0 rounded-xl border px-3 py-2 text-sm"/><button className="px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold">Send</button></form>
        <div className="p-4"><h3 className="font-bold text-slate-800">Next class</h3>{schedule ? <div className="mt-2 p-3 rounded-xl bg-blue-50 text-sm text-blue-950"><strong>{new Date(`${schedule.date}T${schedule.time}`).toLocaleString()}</strong>{schedule.details && <p className="mt-1">{schedule.details}</p>}<p className="text-xs mt-1 text-blue-700">The tutor can update this schedule below.</p></div> : <p className="mt-1 text-xs text-slate-500">No class has been scheduled yet.</p>}
          {role === 'tutor' && <form onSubmit={saveSchedule} className="grid sm:grid-cols-2 gap-2 mt-3"><input required type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border px-3 py-2 text-sm"/><input required type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border px-3 py-2 text-sm"/><input value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} placeholder="Class link / location / notes" className="sm:col-span-2 rounded-xl border px-3 py-2 text-sm"/><button className="sm:col-span-2 justify-self-start px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">Save class time</button></form>}
        </div></section> : <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">Choose an accepted application to open its chat.</div>}
    </div>}
  </div>;
}
