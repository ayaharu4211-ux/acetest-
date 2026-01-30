
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ServiceSection from './components/ServiceSection';
import Footer from './components/Footer';
import CareerPage from './pages/CareerPage';
import ServicesPage from './pages/ServicesPage';
import ContactPage from './pages/ContactPage';
import AboutPage from './pages/AboutPage';
import PortfolioPage from './pages/PortfolioPage';
import { PageId, CompanyData } from './types';
import { INITIAL_DATA } from './constants';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showDataManager, setShowDataManager] = useState(false);
  const [password, setPassword] = useState('');
  const [history, setHistory] = useState<CompanyData[]>([]);
  const [isEditingImage, setIsEditingImage] = useState(false); 
  const [data, setData] = useState<CompanyData>(() => {
    const saved = localStorage.getItem('nexus_cms_data_luxury_v5');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_DATA;
      }
    }
    return INITIAL_DATA;
  });

  const pushToHistory = useCallback((currentState: CompanyData) => {
    setHistory(prev => [JSON.parse(JSON.stringify(currentState)), ...prev].slice(0, 50));
  }, []);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const [previousState, ...remainingHistory] = history;
    setData(previousState);
    setHistory(remainingHistory);
  }, [history]);

  useEffect(() => {
    localStorage.setItem('nexus_cms_data_luxury_v5', JSON.stringify(data));
  }, [data]);

  const updateData = useCallback((path: string, value: any) => {
    setData(prev => {
      pushToHistory(prev);
      const newData = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let target = newData;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!target[parts[i]]) target[parts[i]] = {};
        target = target[parts[i]];
      }
      target[parts[parts.length - 1]] = value;
      return newData;
    });
  }, [pushToHistory]);

  const removeItem = useCallback((path: string, index: number) => {
    if (!window.confirm('この項目を完全に削除してもよろしいですか？')) return;
    setData(prev => {
      pushToHistory(prev);
      const newData = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let target = newData;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!target[parts[i]]) return prev;
        target = target[parts[i]];
      }
      const arrayKey = parts[parts.length - 1];
      const targetArray = target[arrayKey];
      if (Array.isArray(targetArray)) {
        targetArray.splice(index, 1);
        return newData;
      }
      return prev;
    });
  }, [pushToHistory]);

  const moveItem = useCallback((path: string, index: number, direction: 'up' | 'down') => {
    setData(prev => {
      pushToHistory(prev);
      const newData = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let target = newData;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!target[parts[i]]) return prev;
        target = target[parts[i]];
      }
      const arrayKey = parts[parts.length - 1];
      const arr = target[arrayKey];
      if (Array.isArray(arr)) {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex >= 0 && newIndex < arr.length) {
          const item = arr.splice(index, 1)[0];
          arr.splice(newIndex, 0, item);
          return newData;
        }
      }
      return prev;
    });
  }, [pushToHistory]);

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedPassword = password.replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0));
    if (normalizedPassword === '6530') {
      setIsAdmin(true);
      setShowLogin(false);
      setPassword('');
    } else {
      alert('パスワードが正しくありません');
    }
  };

  const handleImport = (jsonStr: string) => {
    try {
      const importedData = JSON.parse(jsonStr);
      if (window.confirm('現在のデータを上書きしてよろしいですか？')) {
        setData(importedData);
        setShowDataManager(false);
        alert('データを読み込みました。');
      }
    } catch (e) {
      alert('データの形式が正しくありません。');
    }
  };

  const EditableText = ({ path, className, element = 'span', hideOnImageEdit = false }: any) => {
    const val = path.split('.').reduce((obj: any, key: any) => obj && obj[key], data);
    const Element = element as any;
    
    if (!isAdmin) return <Element className={className}>{val}</Element>;
    
    const isHidden = isEditingImage && hideOnImageEdit;
    const editStates = isHidden ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto';

    return (
      <Element 
        className={`${className} relative z-[90] ${editStates} transition-all duration-500 hover:outline hover:outline-1 hover:outline-dashed hover:outline-slate-400 cursor-text min-h-[1em] outline-none p-0.5`}
        contentEditable={!isHidden}
        suppressContentEditableWarning
        onBlur={(e: any) => {
          const newText = e.target.innerText;
          if (val !== newText) {
            updateData(path, newText);
          }
        }}
        onClick={(e: any) => e.stopPropagation()}
      >
        {val}
      </Element>
    );
  };

  const EditableImage = ({ path, className, alt }: any) => {
    const src = path.split('.').reduce((obj: any, key: any) => obj && obj[key], data);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [showOptions, setShowOptions] = useState(false);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => { 
          updateData(path, reader.result); 
          closeOptions();
        };
        reader.readAsDataURL(file);
      }
    };

    const openOptions = (e: React.MouseEvent) => {
      if (!isAdmin) return;
      e.preventDefault();
      e.stopPropagation();
      setShowOptions(true);
      setIsEditingImage(true);
    };

    const closeOptions = () => {
      setShowOptions(false);
      setIsEditingImage(false);
    };

    if (!isAdmin) return <img src={src || 'https://via.placeholder.com/800x600'} alt={alt} className={className} />;
    
    return (
      <div 
        className={`relative group/img w-full h-full cursor-pointer ${showOptions ? 'z-[1000000]' : ''}`} 
        onClick={openOptions}
      >
        <img 
          src={src || 'https://via.placeholder.com/800x600'} alt={alt} 
          className={`${className} transition-all duration-700 ${!showOptions ? 'group-hover/img:scale-105' : ''}`}
        />
        
        {!showOptions && (
          <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 transition-all flex items-center justify-center z-10 pointer-events-none">
            <div className="opacity-0 group-hover/img:opacity-100 bg-white/90 text-slate-900 px-4 py-2 rounded-full text-[8px] font-bold tracking-[0.2em] shadow-xl transform translate-y-2 group-hover/img:translate-y-0 transition-all uppercase">
              Click to Edit
            </div>
          </div>
        )}

        {showOptions && (
          <div 
            className="fixed inset-0 z-[1000000] bg-slate-900/80 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-300 pointer-events-auto"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={(e) => { 
                e.preventDefault();
                e.stopPropagation(); 
                closeOptions(); 
            }}
          >
            <div 
                className="bg-white rounded-[2.5rem] shadow-2xl p-10 flex flex-col gap-5 w-full max-w-[360px] border border-white/20 animate-in zoom-in duration-300 relative pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <i className="fa-solid fa-image text-3xl text-slate-400"></i>
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mb-2">Editor Mode</p>
                <h4 className="luxury-serif text-2xl text-slate-900">画像の変更</h4>
              </div>
              
              <button 
                type="button"
                onClick={(e) => { 
                  e.preventDefault();
                  e.stopPropagation();
                  fileInputRef.current?.click(); 
                }} 
                className="w-full bg-slate-900 text-white py-5 px-6 rounded-2xl text-xs font-bold flex items-center justify-center gap-4 hover:bg-slate-800 transition-all shadow-xl active:scale-95 cursor-pointer z-[1000001]"
              >
                <i className="fa-solid fa-cloud-arrow-up text-base"></i>
                PCからアップロード
              </button>
              
              <button 
                type="button"
                onClick={(e) => { 
                  e.stopPropagation();
                  const url = window.prompt('新しい画像のURLを入力してください', typeof src === 'string' ? src : ''); 
                  if (url) {
                    updateData(path, url);
                    closeOptions();
                  }
                }} 
                className="w-full bg-slate-50 text-slate-700 py-5 px-6 rounded-2xl text-xs font-bold flex items-center justify-center gap-4 hover:bg-slate-100 transition-all border border-slate-100 cursor-pointer z-[1000001]"
              >
                <i className="fa-solid fa-link text-base"></i>
                外部URLから指定
              </button>
              
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); closeOptions(); }} 
                className="w-full py-4 text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em] hover:text-slate-900 transition-colors mt-2 cursor-pointer z-[1000001]"
              >
                キャンセル
              </button>
              
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileChange} 
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const ListControls = ({ path, index, listLength }: any) => {
    if (!isAdmin || isEditingImage) return null; 
    return (
      <div className="flex gap-1.5 p-1.5 bg-white/95 rounded-xl shadow-xl border border-slate-100 z-[100] relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); moveItem(path, index, 'up'); }} disabled={index === 0} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-lg disabled:opacity-5 transition-all"><i className="fa-solid fa-arrow-up text-[12px]"></i></button>
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); moveItem(path, index, 'down'); }} disabled={index === listLength - 1} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-lg disabled:opacity-5 transition-all"><i className="fa-solid fa-arrow-down text-[12px]"></i></button>
        <div className="w-px h-5 bg-slate-100 self-center mx-0.5"></div>
        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); removeItem(path, index); }} className="w-8 h-8 flex items-center justify-center text-red-400 hover:text-white hover:bg-red-500 rounded-lg transition-all"><i className="fa-solid fa-trash-can text-[12px]"></i></button>
      </div>
    );
  };

  const commonProps = { data, isAdmin, updateData, EditableText, EditableImage, ListControls, isEditingImage };

  const renderContent = () => {
    switch (currentPage) {
      case 'about': return <AboutPage {...commonProps} />;
      case 'services': return <ServicesPage {...commonProps} navigate={navigate} />;
      case 'portfolio': return <PortfolioPage {...commonProps} />;
      case 'careers': return <CareerPage {...commonProps} navigate={navigate} />;
      case 'contact': return <ContactPage {...commonProps} />;
      default: return (
        <>
          <Hero {...commonProps} navigate={navigate} />
          <ServiceSection {...commonProps} navigate={navigate} />
          <section className="py-24 bg-slate-50">
            <div className="max-w-7xl mx-auto px-6">
              <div className="flex justify-between items-end mb-12 border-b border-slate-200 pb-8">
                <div>
                  <EditableText path="newsLabels.title" className="luxury-serif text-4xl text-slate-900 mb-2 block" element="h2" />
                  <EditableText path="newsLabels.sub" className="text-slate-400 text-[10px] tracking-[0.4em] font-bold uppercase block" element="p" />
                </div>
                {isAdmin && !isEditingImage && (
                  <button onClick={() => updateData('news', [{ id: Date.now().toString(), date: '2024.XX.XX', category: 'NEWS', title: '新しい更新情報' }, ...data.news])} className="text-[10px] font-bold tracking-[0.2em] text-slate-900 border border-slate-900 px-6 py-2 rounded-full hover:bg-slate-900 hover:text-white transition-all">+ NEWS</button>
                )}
              </div>
              <div className="space-y-1">
                {data.news.map((item, idx) => (
                  <div key={item.id} className="py-8 flex flex-col md:flex-row md:items-center gap-8 px-6 hover:bg-white transition-all group relative border-b border-slate-100 last:border-none rounded-2xl">
                    <div className="flex items-center gap-8 min-w-[240px]">
                      <EditableText path={`news.${idx}.date`} className="text-slate-400 font-mono text-sm tracking-tighter" />
                      <EditableText path={`news.${idx}.category`} className="text-[9px] font-bold tracking-widest px-3 py-1 bg-slate-900 text-white rounded shadow-sm" />
                    </div>
                    <EditableText path={`news.${idx}.title`} className="text-slate-800 font-medium text-lg flex-1" />
                    {isAdmin && (
                      <div className="absolute top-1/2 -translate-y-1/2 right-6 opacity-0 group-hover:opacity-100 transition-all scale-95 group-hover:scale-100">
                        <ListControls path="news" index={idx} listLength={data.news.length} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      );
    }
  };

  return (
    <div className={`min-h-screen bg-luxury ${isAdmin ? 'pt-10' : ''}`}>
      {isAdmin && (
        <div className="fixed top-0 left-0 right-0 bg-slate-900 text-white text-[9px] font-bold py-2.5 px-6 z-[2000] flex justify-between items-center uppercase tracking-[0.3em] shadow-xl">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            <span>ADMIN MODE | パスワード: 6530</span>
          </div>
          <div className="flex items-center gap-4">
            {!isEditingImage && (
              <button 
                onClick={() => setShowDataManager(true)} 
                className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded flex items-center gap-2 transition-all"
              >
                <i className="fa-solid fa-database"></i>
                DATA
              </button>
            )}
            {!isEditingImage && (
              <button onClick={() => setIsAdmin(false)} className="bg-white text-slate-900 px-4 py-1 rounded-full text-[8px] font-bold hover:bg-slate-100 transition-all active:scale-95">EXIT</button>
            )}
          </div>
        </div>
      )}

      {isAdmin && !isEditingImage && (
        <div className="fixed bottom-10 right-10 z-[5000] flex flex-col gap-4 items-end pointer-events-none">
          <div className="bg-white/80 backdrop-blur-xl border border-slate-200 p-2 rounded-2xl shadow-2xl flex flex-col gap-2 pointer-events-auto transition-all hover:scale-105">
            <div className="px-4 py-2 border-b border-slate-100 mb-1">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Editing Assistant</p>
            </div>
            <button 
              onClick={undo}
              disabled={history.length === 0}
              className={`flex items-center gap-3 px-6 py-3 rounded-xl transition-all ${
                history.length > 0 
                  ? 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95 shadow-lg' 
                  : 'bg-slate-100 text-slate-300 cursor-not-allowed'
              }`}
            >
              <i className="fa-solid fa-rotate-left"></i>
              <span className="text-xs font-bold tracking-widest uppercase">元に戻す</span>
              {history.length > 0 && <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{history.length}</span>}
            </button>
            <div className="px-4 py-2 flex items-center justify-between gap-6">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Auto Save</span>
              <div className="flex items-center gap-2">
                 <span className="text-[8px] text-green-500 font-bold uppercase">Active</span>
                 <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <Navbar navigate={navigate} currentPath={currentPage} data={data} isAdmin={isAdmin} updateData={updateData} EditableImage={EditableImage} isEditingImage={isEditingImage} />
      <main className="relative z-10">
        {renderContent()}
      </main>
      <Footer onAdminClick={() => setShowLogin(true)} navigate={navigate} companyName={data.companyName} />
      
      {showLogin && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center z-[3000] backdrop-blur-md p-6">
          <div className="bg-white p-12 rounded-[3rem] w-full max-w-md shadow-2xl text-center border border-slate-50">
            <h3 className="luxury-serif text-3xl mb-2 text-slate-900">管理者認証</h3>
            <p className="text-slate-400 text-[10px] tracking-[0.4em] font-bold mb-10 uppercase">PRIVATE ACCESS</p>
            <form onSubmit={handleLogin} className="space-y-8">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-6 py-4 focus:ring-1 focus:ring-slate-900 outline-none text-center tracking-widest text-2xl" placeholder="****" autoFocus />
              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-5 rounded-xl text-xs tracking-widest uppercase hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20">ログイン</button>
              <button type="button" onClick={() => setShowLogin(false)} className="w-full text-slate-400 text-[10px] font-bold tracking-widest uppercase hover:text-slate-900 transition-colors">キャンセル</button>
            </form>
          </div>
        </div>
      )}

      {showDataManager && (
        <div className="fixed inset-0 bg-slate-900/95 z-[9999] backdrop-blur-2xl p-6 md:p-12 overflow-y-auto flex items-center justify-center">
          <div className="bg-white rounded-[3rem] w-full max-w-4xl shadow-2xl p-10 md:p-16 flex flex-col gap-10">
            <div className="flex justify-between items-start">
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em] mb-4">Master Data Manager</p>
                <h3 className="luxury-serif text-4xl text-slate-900">データマネージャー</h3>
              </div>
              <button onClick={() => setShowDataManager(false)} className="text-slate-400 hover:text-slate-900 text-3xl"><i className="fa-solid fa-xmark"></i></button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-6 text-left">
                <h4 className="font-bold text-lg text-slate-800 flex items-center gap-3">
                  <i className="fa-solid fa-file-export text-slate-300"></i>
                  エクスポート（本番反映用）
                </h4>
                <p className="text-sm text-slate-500 leading-relaxed">
                  現在の編集内容をコードとして書き出します。このコードをコピーして、プロジェクト内の <b>constants.tsx</b> の <b>INITIAL_DATA</b> 部分を書き換えると、全員にこの状態が反映されます。
                </p>
                <div className="relative">
                  <textarea 
                    readOnly 
                    value={JSON.stringify(data, null, 2)}
                    className="w-full h-64 bg-slate-50 border border-slate-100 rounded-2xl p-6 font-mono text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all resize-none"
                  />
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(data, null, 2));
                      alert('コードをクリップボードにコピーしました。');
                    }}
                    className="absolute top-4 right-4 bg-white shadow-lg px-4 py-2 rounded-full text-[10px] font-bold text-slate-900 border border-slate-100 hover:bg-slate-50 active:scale-95 transition-all"
                  >
                    <i className="fa-solid fa-copy mr-2"></i>
                    COPY CODE
                  </button>
                </div>
              </div>

              <div className="space-y-6 text-left">
                <h4 className="font-bold text-lg text-slate-800 flex items-center gap-3">
                  <i className="fa-solid fa-file-import text-slate-300"></i>
                  インポート（復元用）
                </h4>
                <p className="text-sm text-slate-500 leading-relaxed">
                  過去に保存したデータコードをここに貼り付けて、サイトの状態を即座に復元します。
                </p>
                <textarea 
                  placeholder="ここにデータを貼り付けてください..."
                  className="w-full h-64 bg-slate-50 border border-slate-100 rounded-2xl p-6 font-mono text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all resize-none"
                  id="importField"
                />
                <button 
                  onClick={() => handleImport((document.getElementById('importField') as HTMLTextAreaElement).value)}
                  className="w-full bg-slate-900 text-white font-bold py-5 rounded-2xl text-xs tracking-[0.2em] uppercase hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20"
                >
                  <i className="fa-solid fa-upload mr-3"></i>
                  データを読み込む
                </button>
              </div>
            </div>

            <div className="pt-8 border-t border-slate-50 text-center">
              <p className="text-[10px] text-slate-300 font-bold uppercase tracking-[0.2em]">
                Note: 編集内容はブラウザのLocalStorageにリアルタイムで自動保存されています。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
