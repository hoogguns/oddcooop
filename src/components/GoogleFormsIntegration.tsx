import React from 'react';
import { FileText } from 'lucide-react';

// Firebase/Google Auth integration removed — no Firebase SDK installed.
// This component is a placeholder until a non-Firebase OAuth approach is implemented.

export const initGoogleAuth = (_onSuccess?: any, _onFailure?: any) => () => {};
export const googleSignIn = async () => null;
export const logoutGoogle = async () => {};

export const GoogleFormsIntegration: React.FC = () => (
  <div className="space-y-6">
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-3">
        <FileText className="w-6 h-6 text-indigo-600" />
        <h2 className="text-xl font-bold text-slate-900">Google Forms Integration</h2>
      </div>
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Coming Soon</h3>
        <p className="text-sm text-slate-500 max-w-md">
          Google Forms integration is being rebuilt without a Firebase dependency.
          Check back in a future update.
        </p>
      </div>
    </div>
  </div>
);
