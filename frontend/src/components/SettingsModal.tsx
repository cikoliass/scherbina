import React, { useState } from 'react';
import { X, Server, ExternalLink, CheckCircle2, AlertCircle, RefreshCw, Key } from 'lucide-react';
import { getCustomApiUrl, setCustomApiUrl } from '../services/api';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshData: () => void;
  currentMd5?: string | null;
  lastModified?: string | null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onRefreshData,
  currentMd5,
  lastModified,
}) => {
  const [apiUrl, setApiUrl] = useState(getCustomApiUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleSave = () => {
    setCustomApiUrl(apiUrl);
    onRefreshData();
    onClose();
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const base = apiUrl.trim().replace(/\/+$/, '');
      const resp = await fetch(`${base}/api/health`, { method: 'GET' });
      if (resp.ok) {
        setTestResult({ ok: true, message: 'Соединение с Backend API успешно установлено!' });
      } else {
        setTestResult({ ok: false, message: `Ошибка сервера: HTTP ${resp.status}` });
      }
    } catch (e: any) {
      setTestResult({ ok: false, message: `Не удалось подключиться: ${e.message}` });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in duration-200">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Настройки синхронизации и API
            </h3>
            <p className="text-xs text-slate-500">
              Параметры источника данных и Яндекс.Диска
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          {/* Custom Backend URL */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Адрес Backend API (FastAPI / Serverless)
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="https://your-api.vercel.app (или оставьте пустым для same-origin)"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 text-xs"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition-colors disabled:opacity-50 shrink-0"
              >
                {testing ? 'Проверка...' : 'Проверить'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Необязательно: без сервера браузер скачивает и парсит свежий .xlsx напрямую с Яндекс.Диска.
            </p>

            {testResult && (
              <div
                className={`mt-2 p-2.5 rounded-xl border flex items-center space-x-2 ${
                  testResult.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Yandex Disk Public Key Info */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
            <div className="flex items-center space-x-1.5 font-semibold text-slate-800">
              <Key className="w-4 h-4 text-indigo-600" />
              <span>Постоянный ключ файла (YANDEX_PUBLIC_KEY)</span>
            </div>
            <code className="block bg-white p-2 rounded-lg border border-slate-200 text-[10px] text-slate-600 break-all select-all font-mono">
              VESG9vwXX67+Wqh1qqbTNbp6eouoOD2Ktk/BhLbJ9oohFg9lIrgzKr8TmDuWrMduq/J6bpmRyOJonT3VoXnDag==
            </code>
            <div className="text-[11px] text-slate-500">
              Файл: <strong className="text-slate-700">2026-2027 - Физика - 10-4.xlsx</strong>
            </div>
          </div>

          {/* Cache & Metadata info */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="font-semibold text-slate-800">Статус локального кэша</div>
            <div className="text-slate-600">MD5: <code className="font-mono text-[11px]">{currentMd5 || '—'}</code></div>
            <div className="text-slate-600">Дата модификации на Диске: {lastModified || '—'}</div>
            <div className="text-slate-600">Интервал авто-опроса: <strong>каждые 30 сек.</strong> (при активной вкладке)</div>
          </div>
        </div>

        {/* Buttons */}
        <div className="mt-6 flex items-center justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Закрыть
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-xs"
          >
            Сохранить настройки
          </button>
        </div>
      </div>
    </div>
  );
};
