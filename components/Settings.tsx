import React, { useState, useRef } from 'react';
import { Settings as SettingsIcon, Camera, Image as ImageIcon, AlertCircle, Save } from 'lucide-react';
import { StorageService } from '../services/storage';
import { ChurchSettings } from '../types';

interface SettingsProps {
  churchId: string;
  onUpdate: () => void;
}

const Settings: React.FC<SettingsProps> = ({ churchId, onUpdate }) => {
  const churchSettings = StorageService.getSettings(churchId);
  const [settingsForm, setSettingsForm] = useState({
    churchName: churchSettings.churchName || '',
    absenceThreshold: churchSettings.absenceThreshold || 4,
    logoUrl: churchSettings.logoUrl || '',
    loginBackgroundUrl: churchSettings.loginBackgroundUrl || ''
  });

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = () => {
    const newSettings: ChurchSettings = {
        ...churchSettings,
        churchName: settingsForm.churchName,
        absenceThreshold: settingsForm.absenceThreshold,
        logoUrl: settingsForm.logoUrl,
        loginBackgroundUrl: settingsForm.loginBackgroundUrl
    };
    StorageService.saveSettings(newSettings);
    alert("Configurações de identidade visual e regras salvas com sucesso!");
    onUpdate();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'bg') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettingsForm(prev => ({
          ...prev,
          [type === 'logo' ? 'logoUrl' : 'loginBackgroundUrl']: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-20">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg">
          <SettingsIcon size={24} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Configurações do Sistema</h2>
          <p className="text-slate-500 text-sm">Personalize a identidade da sua igreja e regras da EBD.</p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
                  <SettingsIcon className="text-blue-600" size={20} />
                  Identidade Visual
              </h3>
              
              <div className="space-y-4">
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nome da Igreja / Ministério</label>
                      <input 
                          type="text" 
                          value={settingsForm.churchName}
                          onChange={e => setSettingsForm({...settingsForm, churchName: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                          placeholder="Ex: AD Brás - Sede Regional"
                      />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Logo (Formatos circulares)</label>
                          <div 
                              onClick={() => logoInputRef.current?.click()}
                              className="h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden group relative"
                          >
                              {settingsForm.logoUrl ? (
                                  <img src={settingsForm.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
                              ) : (
                                  <Camera className="text-slate-300" size={32} />
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase">Trocar Logo</div>
                          </div>
                          <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo')} />
                      </div>

                      <div className="space-y-2">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Fundo da Tela de Login</label>
                          <div 
                              onClick={() => bgInputRef.current?.click()}
                              className="h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden group relative"
                          >
                              {settingsForm.loginBackgroundUrl ? (
                                  <img src={settingsForm.loginBackgroundUrl} alt="Background" className="w-full h-full object-cover" />
                              ) : (
                                  <ImageIcon className="text-slate-300" size={32} />
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase text-center p-2">Trocar Fundo</div>
                          </div>
                          <input type="file" ref={bgInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'bg')} />
                      </div>
                  </div>
              </div>
          </div>

          <div className="space-y-6">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2">
                  <AlertCircle className="text-orange-600" size={20} />
                  Regras de Negócio
              </h3>
              
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Limite de Faltas Consecutivas</label>
                      <div className="flex items-center gap-4">
                          <input 
                              type="number" 
                              min="1" 
                              value={settingsForm.absenceThreshold}
                              onChange={e => setSettingsForm({...settingsForm, absenceThreshold: parseInt(e.target.value) || 1})}
                              className="w-24 bg-white border border-slate-200 rounded-xl p-4 font-black text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <p className="text-[10px] text-slate-500 font-medium leading-tight">
                              Número de faltas seguidas para o sistema sugerir que o aluno seja movido para "Baixa Frequência" automaticamente.
                          </p>
                      </div>
                  </div>
              </div>

              <div className="pt-8 border-t border-slate-100">
                  <button 
                      onClick={handleSaveSettings}
                      className="w-full bg-slate-900 text-white px-8 py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                      <Save size={20} />
                      Salvar Todas as Configurações
                  </button>
              </div>
          </div>
      </div>

      <div className="text-center py-8 opacity-40">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sistema EBD Gestor Pro - {new Date().getFullYear()}</p>
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em]">Configurações da Unidade Local</p>
      </div>
    </div>
  );
};

export default Settings;