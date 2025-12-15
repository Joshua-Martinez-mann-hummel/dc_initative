import React, { useState, useRef, useEffect } from 'react';
import { Upload, CheckCircle, ShieldCheck, CloudUpload, Loader2, Send } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { createClient } from '@supabase/supabase-js';

// --- CONFIGURATION ---
const SERVICE_ID = 'service_9bbzvmk';
const TEMPLATE_ID = 'template_w0lm15f';
const PUBLIC_KEY = 'Rs2jl30ytvH146bDU';

// --- SUPABASE CONFIGURATION ---
const SUPABASE_URL = 'https://ekirceiiriefwmorbnbq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVraXJjZWlpcmllZndtb3JibmJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MTc4NzksImV4cCI6MjA4MTM5Mzg3OX0.ifGtkJGNySM2oI56aFFIObcIs_gHX64nA7NOiw0GI0Y';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const App = () => {
  const form = useRef();
  const inputRef = useRef();
  const payloadInputRef = useRef();

  // Initialize EmailJS
  useEffect(() => {
    emailjs.init(PUBLIC_KEY);
  }, []);

  const [status, setStatus] = useState('idle');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    activityType: '',
    date: new Date().toISOString().split('T')[0],
    customerName: '',
    notes: '',
    file: null
  });

  // 1. Create a "Clean" payload string that updates whenever formData changes
  // We explicitly create a new object containing ONLY text fields to avoid the 50KB limit
  const jsonPayloadString = JSON.stringify({
    firstName: formData.firstName,
    lastName: formData.lastName,
    email: formData.email,
    company: formData.company,
    activityType: formData.activityType,
    date: formData.date,
    customerName: formData.customerName,
    notes: formData.notes
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, file: e.target.files[0] }));
    }
  };

  const uploadFileToSupabase = async (file) => {
    const fileName = `${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage
      .from('proofs')
      .upload(fileName, file);

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage
      .from('proofs')
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.file) {
      alert("Please upload a proof of engagement file.");
      return;
    }

    try {
      setStatus('uploading');

      // 1. Upload to Supabase
      const publicUrl = await uploadFileToSupabase(formData.file);

      // 2. Update payload with URL (manually update hidden input)
      const finalPayload = JSON.stringify({
        ...JSON.parse(jsonPayloadString),
        file_url: publicUrl
      });
      
      if (payloadInputRef.current) {
        payloadInputRef.current.value = finalPayload;
      }

      setStatus('submitting');

      // 3. Send EmailJS Form
      const result = await emailjs.sendForm(
        SERVICE_ID,
        TEMPLATE_ID,
        e.target,
        PUBLIC_KEY
      );

      console.log('SUCCESS!', result.text);
      setStatus('success');

    } catch (error) {
      console.log('FAILED...', error);
      alert("Failed: " + (error.message || error.text));
      setStatus('idle');
    }
  };

  // --- SUCCESS VIEW ---
  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-lg w-full rounded-xl shadow-xl p-10 text-center">
          <div className="mx-auto bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Submission Successful</h2>
          <p className="text-gray-600 mb-8">
             Activity for <span className="font-semibold text-gray-900">{formData.customerName}</span> has been logged.
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors shadow-sm"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans py-10 px-4 sm:px-6">
      
      {/* HEADER */}
      <div className="text-center mb-10">
        <div className="flex justify-center mb-3">
          <ShieldCheck className="w-12 h-12 text-green-600" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          Core 20 <span className="text-green-600">Data Center</span> Growth Initiative
        </h1>
        <p className="text-gray-500 mt-2 font-medium">Engagement & Activity Submission Portal</p>
      </div>

      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
        
        {/* FORM START */}
        <form onSubmit={handleSubmit} className="p-8 sm:p-10 space-y-10" encType="multipart/form-data">

          {/* HIDDEN INPUTS (Ensures EmailJS gets the right variable names) */}
          <input type="hidden" name="first_name" value={formData.firstName} />
          <input type="hidden" name="last_name" value={formData.lastName} />
          <input type="hidden" name="email" value={formData.email} />
          {/* Note: We map 'distributor_name' to the visible inputs below, or via this hidden field if needed */}
          <input type="hidden" name="distributor_name" value={formData.company} />
          <input type="hidden" name="activity_type" value={formData.activityType} />
          <input type="hidden" name="date" value={formData.date} />
          <input type="hidden" name="customer_name" value={formData.customerName} />
          <input type="hidden" name="json_payload" ref={payloadInputRef} value={jsonPayloadString} />


          {/* --- SECTION 1: DISTRIBUTOR INFO --- */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b pb-3 border-gray-100">
               <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-700 font-bold text-sm">1</div>
               <h2 className="text-xl font-bold text-gray-800">Distributor Information</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">First Name</label>
                <input
                  type="text" name="firstName" placeholder="e.g. John" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.firstName} onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Last Name</label>
                <input
                  type="text" name="lastName" placeholder="e.g. Doe" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.lastName} onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
                <input
                  type="email" name="email" placeholder="john.doe@distributor.com" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.email} onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Distributor Company</label>
                <select
                  name="company" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.company} onChange={handleInputChange}
                >
                  <option value="">Select Company...</option>
                  <option value="Air Filter Systems (VA)">Air Filter Systems (VA)</option>
                  <option value="Capital Air Filter">Capital Air Filter</option>
                  <option value="Carolina Air Filters">Carolina Air Filters</option>
                  <option value="Filter Pro USA LLC">Filter Pro USA LLC</option>
                  <option value="Jack T Carter">Jack T Carter</option>
                  <option value="United Air Filter Company">United Air Filter Company</option>
                  <option value="Air Filter Solutions">Air Filter Solutions</option>
                  <option value="PCI Filtration Services">PCI Filtration Services</option>
                  <option value="Air Filter Superstore">Air Filter Superstore</option>
                  <option value="DRZ">DRZ</option>
                  <option value="Joe Fly Filtration">Joe Fly Filtration</option>
                  <option value="PacWest Air Filter">PacWest Air Filter</option>
                  <option value="SoCal Filters and Service">SoCal Filters and Service</option>
                  <option value="ACIA">ACIA</option>
                  <option value="Advanced Air Service Group">Advanced Air Service Group</option>
                  <option value="Air Rite Service Supply">Air Rite Service Supply</option>
                  <option value="Clark Air Systems">Clark Air Systems</option>
                  <option value="IFS">IFS</option>
                  <option value="Tech Valley Filtration">Tech Valley Filtration</option>
                  <option value="TS Air Sciences">TS Air Sciences</option>
                </select>
              </div>
            </div>
          </div>


          {/* --- SECTION 2: ENGAGEMENT DETAILS --- */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b pb-3 border-gray-100">
               <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-700 font-bold text-sm">2</div>
               <h2 className="text-xl font-bold text-gray-800">Engagement Details</h2>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Activity Type</label>
              <select
                name="activityType" required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                value={formData.activityType} onChange={handleInputChange}
              >
                <option value="">Select Activity...</option>
                <option value="Documented Meeting (Decision Maker)">Documented Meeting (Decision Maker)</option>
                <option value="Project Registration">Project Registration</option>
                <option value="Product Trial/Energy Validation">Product Trial/Energy Validation</option>
                <option value="TCO Assesment & Proposal">TCO Assesment & Proposal</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Date of Activity</label>
                <input
                  type="date" name="date" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.date} onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Customer / Data Center Name</label>
                <input
                  type="text" name="customerName" placeholder="e.g. AWS Ohio Region" required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 transition-all"
                  value={formData.customerName} onChange={handleInputChange}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Outcome / Notes</label>
              <textarea
                name="notes" rows={4} placeholder="Brief summary of the discussion or next steps..."
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-gray-50 resize-none transition-all"
                value={formData.notes} onChange={handleInputChange}
              />
            </div>
          </div>


          {/* --- SECTION 3: PROOF --- */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b pb-3 border-gray-100">
               <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-700 font-bold text-sm">3</div>
               <h2 className="text-xl font-bold text-gray-800">Proof of Validation</h2>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 flex flex-col items-center justify-center text-center border-dashed border-2 hover:border-blue-400 hover:bg-blue-100 transition-all relative">
               {formData.file ? (
                  <div className="flex flex-col items-center animate-in zoom-in duration-300">
                    <CheckCircle className="h-14 w-14 text-green-600 mb-3" />
                    <p className="text-lg font-bold text-gray-900">{formData.file.name}</p>
                    <p className="text-sm text-gray-600 mb-2">
                      {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <span className="text-xs font-semibold text-green-700 bg-green-100 px-3 py-1 rounded-full">File Selected</span>
                  </div>
               ) : (
                  <>
                    <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                       <CloudUpload className="h-10 w-10 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Click to upload proof</h3>
                    <p className="text-gray-500 mt-2 max-w-sm">
                      Upload meeting notes, sign-in sheets, or TCO exports.
                    </p>
                    <p className="text-xs text-gray-400 mt-4 border border-blue-200 px-3 py-1 rounded bg-white">
                      PDF, JPG, PNG (MAX 10MB)
                    </p>
                  </>
               )}
               
               {/* File Input for EmailJS */}
               <input
                  ref={inputRef}
                  type="file" // Removed name="my_file" to prevent EmailJS attachment
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
               />
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-6">
            <button
              type="submit"
              disabled={status === 'submitting' || status === 'uploading'}
              className="w-full flex justify-center items-center py-4 px-6 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 disabled:opacity-70 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5"
            >
              {status === 'submitting' || status === 'uploading' ? (
                <>
                  <Loader2 className="animate-spin -ml-1 mr-3 h-6 w-6" />
                  {status === 'uploading' ? 'Uploading to Secure Storage...' : 'Sending Submission...'}
                </>
              ) : (
                <>
                  Submit Activity <Send className="ml-2 -mr-1 h-5 w-5" />
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default App;