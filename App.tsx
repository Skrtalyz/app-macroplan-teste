
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppSettings, MealAnalysis, Ingredient, ColorPalette, ThemeMode } from './types';
import { PALETTE_CONFIG } from './constants';
import GlassCard from './components/GlassCard';
import Camera from './components/Camera';
import MacrosChart from './components/MacrosChart';
import { analyzeMealImage } from './services/geminiService';
import { 
  Camera as CameraIcon, 
  Upload, 
  Trash2, 
  Plus, 
  RefreshCw, 
  Sun, 
  Moon, 
  Monitor, 
  Palette,
  AlertCircle,
  X,
  PieChart as ChartIcon
} from 'lucide-react';

const App = () => {
  // --- State Management ---
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('nutrilens_settings_v3');
      return saved ? JSON.parse(saved) : { theme: 'dark', palette: 'blue' };
    } catch {
      return { theme: 'dark', palette: 'blue' };
    }
  });

  const [image, setImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Theme Logic ---
  const isDark = useMemo(() => {
    if (settings.theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return settings.theme === 'dark';
  }, [settings.theme]);

  const palette = useMemo(() => PALETTE_CONFIG[settings.palette], [settings.palette]);

  useEffect(() => {
    localStorage.setItem('nutrilens_settings_v3', JSON.stringify(settings));
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings, isDark]);

  // --- Handlers ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
        setAnalysis(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const onAnalyze = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeMealImage(image);
      setAnalysis(result);
    } catch (err: any) {
      setError(err.message || "Erro inesperado na análise. Tente novamente.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateIngredient = (id: string, field: keyof Ingredient, value: any) => {
    if (!analysis) return;
    const updatedIngredients = analysis.ingredients.map(ing => 
      ing.id === id ? { ...ing, [field]: value } : ing
    );
    setAnalysis({ ...analysis, ingredients: updatedIngredients });
  };

  const removeIngredient = (id: string) => {
    if (!analysis) return;
    setAnalysis({ 
      ...analysis, 
      ingredients: analysis.ingredients.filter(i => i.id !== id) 
    });
  };

  const addIngredient = () => {
    if (!analysis) return;
    const newIng: Ingredient = {
      id: crypto.randomUUID(),
      name: "Novo Ingrediente",
      amount: "100g",
      protein: 0,
      carbs: 0,
      fat: 0,
      calories: 0
    };
    setAnalysis({ ...analysis, ingredients: [...analysis.ingredients, newIng] });
  };

  const totalCalories = useMemo(() => {
    return analysis?.ingredients.reduce((acc, curr) => acc + curr.calories, 0) || 0;
  }, [analysis]);

  return (
    <div className={`min-h-screen transition-all duration-700 ease-in-out pb-24 ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Background decoration */}
      <div className={`fixed -top-[20%] -left-[10%] w-[60%] h-[60%] rounded-full blur-[140px] opacity-20 pointer-events-none transition-all duration-1000 ${palette.primary}`} />

      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl border-b border-white/10 dark:border-white/5 bg-white/30 dark:bg-black/20">
        <div className="max-w-4xl mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg ${palette.primary} animate-pulse-slow`}>
              <ChartIcon className="text-white" size={20} />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-xl tracking-tight leading-none">NutriLens</span>
              <span className="text-[10px] opacity-40 uppercase tracking-widest font-bold">AI Analyzer</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 bg-white/5 rounded-full border border-white/10">
              {(['blue', 'pink', 'green', 'purple'] as ColorPalette[]).map(p => (
                <button
                  key={p}
                  onClick={() => setSettings(s => ({ ...s, palette: p }))}
                  className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${PALETTE_CONFIG[p].primary} ${settings.palette === p ? 'scale-125 ring-2 ring-white/50' : 'opacity-40'}`}
                />
              ))}
            </div>
            
            <button 
              onClick={() => setSettings(s => ({ ...s, theme: isDark ? 'light' : 'dark' }))}
              className="p-2.5 rounded-xl hover:bg-white/10 transition-all border border-transparent hover:border-white/10"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-10 space-y-10">
        
        {/* Warning if no key */}
        {!process.env.API_KEY && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-sm flex items-center gap-3">
            <AlertCircle size={20} />
            <p><strong>Dica:</strong> Para análise real, configure <code>VITE_GEMINI_API_KEY</code> no seu ambiente.</p>
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Capture Card */}
          <GlassCard className="group relative overflow-hidden flex flex-col justify-between min-h-[400px]">
            {image ? (
              <div className="space-y-6">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 shadow-inner bg-black/20">
                  <img src={image} alt="Refeição" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => { setImage(null); setAnalysis(null); setError(null); }}
                    className="absolute top-4 right-4 p-2.5 bg-black/60 backdrop-blur-md rounded-full text-white hover:bg-black/80 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {!analysis && !isAnalyzing && (
                  <button 
                    onClick={onAnalyze}
                    className={`w-full py-5 rounded-2xl font-bold text-white shadow-2xl ${palette.primary} flex items-center justify-center gap-3 transition-all hover:brightness-110 active:scale-95`}
                  >
                    <RefreshCw size={22} className={isAnalyzing ? 'animate-spin' : ''} />
                    Analisar Refeição
                  </button>
                )}
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-8">
                <div className={`w-24 h-24 rounded-[2rem] flex items-center justify-center bg-white/5 border border-white/10 text-white/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-700`}>
                  <CameraIcon size={48} strokeWidth={1} />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold">Inicie sua Análise</h2>
                  <p className="text-sm opacity-50 max-w-[280px] mx-auto">Tire uma foto ou carregue da galeria para desvendar os macros do seu prato.</p>
                </div>
                
                <div className="flex flex-col w-full gap-4">
                  <button 
                    onClick={() => setShowCamera(true)}
                    className={`w-full py-5 rounded-2xl font-bold text-white shadow-xl ${palette.primary} flex items-center justify-center gap-3 transition-all hover:shadow-2xl active:scale-95`}
                  >
                    <CameraIcon size={22} />
                    Abrir Câmera
                  </button>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-5 rounded-2xl font-bold bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center justify-center gap-3 active:scale-95"
                  >
                    <Upload size={22} />
                    Carregar Galeria
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileUpload} 
                  />
                </div>
              </div>
            )}

            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center space-y-4 z-10 rounded-3xl">
                <div className={`w-16 h-16 border-4 border-white/10 border-t-white rounded-full animate-spin`} />
                <p className="font-bold text-lg text-white">Interpretando imagem...</p>
              </div>
            )}
          </GlassCard>

          {/* Error Message */}
          {error && (
            <div className="p-6 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-500 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle size={20} />
                Ops! Algo deu errado.
              </div>
              <p className="text-sm opacity-80">{error}</p>
              <button 
                onClick={onAnalyze}
                className="mt-4 py-2 px-4 rounded-xl bg-red-500 text-white text-sm font-bold w-fit active:scale-95"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {/* Results Summary & Chart */}
          {analysis && !isAnalyzing && (
            <div className="space-y-6">
              <GlassCard className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                  <span className="text-[10px] uppercase font-bold opacity-40">Total Calórico</span>
                  <span className="text-3xl font-black">{totalCalories}</span>
                  <span className="text-xs opacity-40">kcal</span>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col items-center justify-center">
                  <span className="text-[10px] uppercase font-bold opacity-40">Ingredientes</span>
                  <span className="text-3xl font-black">{analysis.ingredients.length}</span>
                  <span className="text-xs opacity-40">itens detectados</span>
                </div>
              </GlassCard>

              <GlassCard>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold flex items-center gap-2">
                    <ChartIcon size={18} />
                    Macronutrientes
                  </h3>
                </div>
                <MacrosChart ingredients={analysis.ingredients} palette={palette} />
              </GlassCard>
            </div>
          )}
        </section>

        {/* Ingredients Detail List */}
        {analysis && !isAnalyzing && (
          <section className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h2 className="text-2xl font-bold tracking-tight">Detalhamento</h2>
              <button 
                onClick={addIngredient}
                className={`p-2.5 rounded-xl text-white shadow-lg ${palette.primary} transition-all active:scale-90`}
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analysis.ingredients.map(ing => (
                <GlassCard key={ing.id} className="group/item hover:border-white/20">
                  <div className="flex justify-between items-start mb-4">
                    <input 
                      className="bg-transparent text-lg font-bold border-b border-transparent focus:border-white/20 focus:outline-none w-full mr-2"
                      value={ing.name}
                      onChange={(e) => updateIngredient(ing.id, 'name', e.target.value)}
                    />
                    <button 
                      onClick={() => removeIngredient(ing.id)}
                      className="p-2 text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover/item:opacity-100"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase opacity-40 font-bold">Quantidade</label>
                      <input 
                        className="w-full bg-white/5 p-2 rounded-xl text-sm focus:outline-none focus:bg-white/10 transition-all"
                        value={ing.amount}
                        onChange={(e) => updateIngredient(ing.id, 'amount', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase opacity-40 font-bold">Calorias (kcal)</label>
                      <input 
                        type="number"
                        className="w-full bg-white/5 p-2 rounded-xl text-sm focus:outline-none focus:bg-white/10 transition-all"
                        value={ing.calories}
                        onChange={(e) => updateIngredient(ing.id, 'calories', Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div className="bg-blue-500/10 p-2 rounded-xl border border-blue-500/20">
                      <label className="block text-[8px] uppercase font-bold text-blue-400">Proteína</label>
                      <input 
                        type="number"
                        className="w-full bg-transparent text-sm font-bold focus:outline-none"
                        value={ing.protein}
                        onChange={(e) => updateIngredient(ing.id, 'protein', Number(e.target.value))}
                      />
                    </div>
                    <div className="bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20">
                      <label className="block text-[8px] uppercase font-bold text-emerald-400">Carbos</label>
                      <input 
                        type="number"
                        className="w-full bg-transparent text-sm font-bold focus:outline-none"
                        value={ing.carbs}
                        onChange={(e) => updateIngredient(ing.id, 'carbs', Number(e.target.value))}
                      />
                    </div>
                    <div className="bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                      <label className="block text-[8px] uppercase font-bold text-amber-400">Gordura</label>
                      <input 
                        type="number"
                        className="w-full bg-transparent text-sm font-bold focus:outline-none"
                        value={ing.fat}
                        onChange={(e) => updateIngredient(ing.id, 'fat', Number(e.target.value))}
                      />
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </section>
        )}

      </main>

      {/* Camera Component */}
      {showCamera && (
        <Camera 
          onCapture={(dataUrl) => {
            setImage(dataUrl);
            setShowCamera(false);
            setAnalysis(null);
            setError(null);
          }}
          onCancel={() => setShowCamera(false)}
        />
      )}

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 flex flex-col items-center pointer-events-none">
        <div className="px-4 py-2 rounded-full glass-panel flex items-center gap-4 border border-white/5">
           <span className="text-[10px] opacity-40 font-bold uppercase tracking-widest">Versão do app: 0.1</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
