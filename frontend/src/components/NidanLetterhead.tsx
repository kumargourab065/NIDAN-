import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export interface PatientHeaderData {
  patientName: string;
  ageGender: string;
  referBy: string;
  regCentre: string;
  clientName: string;
  registrationNo: string;
  regDate: string;
  reportDate: string;
}

interface NidanLetterheadHeaderProps {
  templateName: string;
  patient: PatientHeaderData;
  editable?: boolean;
  onChangePatient?: (field: keyof PatientHeaderData, value: string) => void;
}

export const NidanLetterheadHeader: React.FC<NidanLetterheadHeaderProps> = ({
  templateName,
  patient,
  editable = false,
  onChangePatient,
}) => {
  const renderField = (field: keyof PatientHeaderData, extraClass = '') => {
    if (!editable || !onChangePatient) {
      return <span className={`font-medium text-slate-900 ${extraClass}`}>{patient[field]}</span>;
    }
    return (
      <input
        type="text"
        value={patient[field]}
        onChange={(e) => onChangePatient(field, e.target.value)}
        className={`bg-transparent border-0 focus:outline-none focus:bg-teal-50/60 px-0.5 py-0 leading-4 h-4 text-slate-900 w-full ${extraClass}`}
      />
    );
  };

  return (
    <div className="select-none mb-3 font-times">
      {/* Top Gradient Banner with White Odia Title & Large Red Nidan Logo */}
      <div
        className="px-5 pt-3 pb-2 flex items-center justify-between rounded-t-sm"
        style={{
          background:
            'linear-gradient(135deg, #8cc8bd 0%, #cce8e2 42%, #ffffff 100%)',
        }}
      >
        <div
          className="text-3xl font-bold tracking-wide text-white pl-2"
          style={{ textShadow: '0 1px 3px rgba(15, 60, 52, 0.55)' }}
        >
          ନିଦାନ
        </div>
        <div className="flex items-center gap-2.5">
          {/* Emblem cropped cleanly from nidan-logo.png */}
          <div className="w-16 h-16 overflow-hidden shrink-0">
            <img
              src="/nidan-logo.png"
              alt="Nidan Emblem"
              className="h-16 max-w-none object-left object-contain mix-blend-multiply"
            />
          </div>
          <div className="flex flex-col items-start">
            <div className="text-4xl font-extrabold tracking-widest leading-none text-[#d63333] font-serif">
              NIDAN
            </div>
            <div className="text-[11px] font-semibold tracking-wider text-slate-700 mt-0.5">
              DIAGNOSTIC &amp; RESEARCH CENTRE
            </div>
            <div className="text-[11px] italic text-slate-600 font-serif">
              A New Dimension to Medical Imaging
            </div>
          </div>
        </div>
      </div>

      {/* Patient Details + QR + Barcode */}
      <div className="px-2 pt-2.5 pb-2 grid grid-cols-12 gap-1 items-start text-[11.5px] leading-4 font-serif">
        {/* Left Patient Info */}
        <div className="col-span-5 space-y-1">
          <div className="grid grid-cols-[88px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Patient Name</span>
            <span>:</span>
            {renderField('patientName')}
          </div>
          <div className="grid grid-cols-[88px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Age/Gender</span>
            <span>:</span>
            {renderField('ageGender')}
          </div>
          <div className="grid grid-cols-[88px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Refer By</span>
            <span>:</span>
            {renderField('referBy')}
          </div>
          <div className="grid grid-cols-[88px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Reg. Centre</span>
            <span>:</span>
            {renderField('regCentre')}
          </div>
          <div className="grid grid-cols-[88px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Client Name</span>
            <span>:</span>
            {renderField('clientName')}
          </div>
        </div>

        {/* Center Real Scannable QR Verification Block */}
        <div className="col-span-2 flex items-center justify-center gap-0.5 pt-2">
          <span
            className="text-[8px] text-slate-700 tracking-tight whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            Scan To Verify
          </span>
          <QRCodeSVG
            value={`NIDAN DIAGNOSTIC & RESEARCH CENTRE\nRegistration No: ${patient.registrationNo}\nReport Date: ${patient.reportDate}`}
            size={56}
            level="M"
            bgColor="#ffffff"
            fgColor="#0f172a"
            className="shrink-0"
          />
        </div>

        {/* Right Barcode & Registration Info */}
        <div className="col-span-5 space-y-1">
          {/* Barcode positioned directly above the Registration No value */}
          <div className="grid grid-cols-[105px_8px_1fr] mb-1">
            <span />
            <span />
            <svg viewBox="0 0 180 28" className="h-7 w-full max-w-[165px] text-slate-900" preserveAspectRatio="none" aria-label="Registration Barcode">
              <path
                d="M2 0h2v28H2zm4 0h1v28H6zm3 0h3v28H9zm5 0h1v28h-1zm2 0h2v28h-2zm4 0h1v28h-1zm3 0h3v28h-3zm5 0h1v28h-1zm2 0h2v28h-2zm4 0h2v28h-2zm4 0h1v28h-1zm2 0h3v28h-3zm5 0h1v28h-1zm2 0h2v28h-2zm4 0h1v28h-1zm2 0h3v28h-3zm5 0h2v28h-2zm4 0h1v28h-1zm2 0h2v28h-2zm4 0h2v28h-2zm4 0h1v28h-1zm2 0h3v28h-3zm5 0h1v28h-1zm2 0h2v28h-2zm4 0h1v28h-1zm2 0h3v28h-3zm5 0h2v28h-2zm4 0h1v28h-1zm2 0h2v28h-2zm4 0h3v28h-3zm5 0h1v28h-1zm2 0h2v28h-2zm4 0h1v28h-1zm3 0h2v28h-2zm4 0h2v28h-2zm4 0h1v28h-1zm3 0h2v28h-2z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="grid grid-cols-[105px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Registration No</span>
            <span>:</span>
            {renderField('registrationNo', 'whitespace-nowrap')}
          </div>
          <div className="grid grid-cols-[105px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Reg. Date</span>
            <span>:</span>
            {renderField('regDate', 'whitespace-nowrap')}
          </div>
          <div className="grid grid-cols-[105px_8px_1fr] items-center h-4">
            <span className="font-semibold text-slate-900 whitespace-nowrap">Report Date</span>
            <span>:</span>
            {renderField('reportDate', 'whitespace-nowrap')}
          </div>
        </div>
      </div>

      {/* Centered Report Title Bar */}
      <div className="border-y border-slate-700 py-1 text-center font-bold text-[13px] tracking-wide text-slate-900 uppercase font-times">
        {templateName}
      </div>
    </div>
  );
};

export const NidanLetterheadFooter: React.FC<{ reportDate?: string }> = ({
  reportDate = '',
}) => {
  return (
    <div className="select-none mt-6 pt-3 border-t border-slate-500 font-times">
      {/* Checked By + Page + Radiologist Signature */}
      <div className="flex items-end justify-between text-[11px] text-slate-800 px-1 mb-2">
        <div>
          <div className="font-semibold">Checked By : SRABANI SAHOO</div>
          <div className="text-[9px] text-slate-600 leading-tight mt-0.5">
            <div>Print On : {reportDate || '22-Dec-26 10:04 AM'}</div>
            <div>Print By : SRABANI</div>
            <div>Print From : Nidan-Bapuji Nagar [Nidan BBS]</div>
          </div>
        </div>

        <div className="text-[10px] font-medium text-slate-700 pb-1">Page: 1 | 1</div>

        <div className="text-right pt-6">
          <div className="font-bold text-xs text-slate-900">Dr. Smrutismita Hota, MD</div>
          <div className="text-[10px] text-slate-700">Consultant Radiologist</div>
        </div>
      </div>

      {/* Technical Disclaimer */}
      <div className="text-[9px] leading-tight text-center font-semibold text-slate-800 px-2 mb-1.5">
        This is a technical report, it should be interpreted by medical professional. In case of any
        discrepancy in the form of interpretation / clinical radiological mismatch of findings /
        further clarification about the report / request for review of the report, the treating
        consultant may contact @ +91 9861122975, +91 9348513801, nidanreporting@gmail.com
      </div>

      {/* Bottom 4-Branch Strip */}
      <div
        className="grid grid-cols-4 gap-1 px-2.5 py-2 text-[8.5px] leading-tight text-slate-800 rounded-b-sm"
        style={{
          background:
            'linear-gradient(90deg, #b8ddd5 0%, #d4ece6 50%, #b8ddd5 100%)',
        }}
      >
        <div className="border-r border-amber-500/70 pr-1.5">
          <div className="font-bold">BRAHMAPUR : Infront of D.I.G. Office</div>
          <div>☎ 98611-22975, 63728 03501</div>
          <div>63728 03500, 93485 13801</div>
          <div>nidandiagnosticiso2001@gmail.com</div>
        </div>
        <div className="border-r border-amber-500/70 px-1.5">
          <div className="font-bold">BHUBANESWAR : 119, Bapuji Nagar, 1st Floor</div>
          <div>☎ 90400 50033, 90400 50022</div>
          <div>email : nidanbbsr@gmail.com</div>
        </div>
        <div className="border-r border-amber-500/70 px-1.5">
          <div className="font-bold">AIIMS BBSR : N-2, Near AIIMS BBSR</div>
          <div>☎ +91 674-2974120, 84809 42098</div>
          <div>email : aiimsnidan@gmail.com</div>
        </div>
        <div className="pl-1.5">
          <div className="font-bold">JEYPORE : NH-26, Near Railway Station</div>
          <div>Road, Umuri, Dist. Koraput 764001</div>
          <div>☎ +91 06854-233101</div>
          <div>email : nidanjeypore@gmail.com</div>
        </div>
      </div>
    </div>
  );
};
