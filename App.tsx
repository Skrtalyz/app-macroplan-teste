
import React, { useState, useEffect, useCallback } from 'react';
import { AppSettings, MealAnalysis, Ingredient, ColorPalette, ThemeMode } from './types';
import { PALETTE_CONFIG } from './constants';
import GlassCard from './components/GlassCard';
import Camera from './components/Camera';
import MacrosChart from './components/MacrosChart';
import { analyzeMealImage } from './services/geminiService';

const App: React.FC = () => {
  // --- State ---
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('nutrilens_settings');
    return saved ? JSON.parse(saved) : { theme: 'system', palette: 'blue' };
  });

  const [image, setImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Theme Logic ---
  const currentPalette = PALETTE_CONFIG[settings.palette];
  const isDark = settings.theme === 'dark' || 
    (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    localStorage.setItem('nutrilens_settings', JSON.stringify(settings));
    document.documentElement.classList.toggle('dark', isDark);
  }, [settings, isDark]);

  // --- Handlers ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setImage(event.target?.result as string);
      reader.readAsDataURL(file);
      setAnalysis(null);
      setError(null);
    }
  };

  const startAnalysis = async () => {
    if (!image) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const result = await analyzeMealImage(image);
      setAnalysis(result);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateMealName = (name: string) => {
    if (analysis) setAnalysis({ ...analysis, name });
  };

  const removeIngredient = (id: string) => {
    if (!analysis) return;
    const filtered = analysis.ingredients.filter(i => i.id !== id);
    setAnalysis({ ...analysis, ingredients: filtered });
  };

  const addIngredient = () => {
    if (!analysis) return;
    const newIng: Ingredient = {
      id: Math.random().toString(36).substr(2, 9),
      name: "New Ingredient",
      amount: "100g",
      protein: 0,
      carbs: 0,
      fat: 0,
      calories: 0
    };
    setAnalysis({ ...analysis, ingredients: [...analysis.ingredients, newIng] });
  };

  const updateIngredient = (id: string, field: keyof Ingredient, value: any) => {
    if (!analysis) return;
    const updated = analysis.ingredients.map(ing => {
      if (ing.id === id) {
        return { ...ing, [field]: value };
      }
      return ing;
    });
    setAnalysis({ ...analysis, ingredients: updated });
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 bg-gradient-to-br ${currentPalette.gradient} ${isDark ? 'bg-black text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/5 backdrop-blur-md border-b border-white/10">
        <div className="max-w-2xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl ${currentPalette.primary} shadow-lg flex items-center justify-center`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>
            </div>
            <h1 className="font-bold text-xl tracking-tight">NutriLens</h1>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => {
                const palettes: ColorPalette[] = ['blue', 'pink', 'green', 'purple'];
                const next = palettes[(palettes.indexOf(settings.palette) + 1) % palettes.length];
                setSettings({ ...settings, palette: next });
              }}
              className={`w-8 h-8 rounded-full ${currentPalette.primary} border-2 border-white/20`}
            />
            <button 
              onClick={() => setSettings({ ...settings, theme: isDark ? 'light' : 'dark' })}
              className="p-1 text-white/60 hover:text-white transition-colors"
            >
              {isDark ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 pt-24 pb-32">
        
        {/* Initial View / Image Preview */}
        <section className="space-y-6">
          <GlassCard className="relative overflow-hidden group">
            {image ? (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden aspect-video">
                  <img src={image} alt="Meal Preview" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => { setImage(null); setAnalysis(null); }}
                    className="absolute top-4 right-4 p-2 bg-black/50 backdrop-blur-md rounded-full text-white hover:bg-black/70 transition-all"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>
                
                {!analysis && !isAnalyzing && (
                  <button 
                    onClick={startAnalysis}
                    className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${currentPalette.primary}`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    Analisar Refeição
                  </button>
                )}
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center gap-6">
                <div className={`w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/40 group-hover:scale-110 transition-transform duration-500`}>
                   <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-xl font-bold">Inicie sua análise</h2>
                  <p className="text-white/40 max-w-xs mx-auto text-sm">Tire uma foto do seu prato ou faça o upload da galeria para obter informações nutricionais instantâneas.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full px-4">
                  <button 
                    onClick={() => setShowCamera(true)}
                    className={`flex-1 py-4 rounded-2xl font-bold text-white shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${currentPalette.primary}`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                    Tirar Foto
                  </button>
                  <label className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-white/80 hover:bg-white/10 transition-all cursor-pointer flex items-center justify-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                    Galeria
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Loading State */}
          {isAnalyzing && (
            <GlassCard className="py-12 flex flex-col items-center gap-6">
              <div className="relative">
                <div className={`w-16 h-16 border-4 border-white/10 border-t-blue-500 rounded-full animate-spin`} />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold">Analisando imagem...</h3>
                <p className="text-white/40 text-sm">Nossa IA está identificando cada ingrediente.</p>
              </div>
            </GlassCard>
          )}

          {/* Error View */}
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-2xl text-red-200 text-sm flex items-center gap-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
              <div>
                <p className="font-bold">Aviso</p>
                <p>{error}</p>
                {!process.env.API_KEY && (
                  <p className="mt-2 text-xs opacity-70 italic">Dica: Adicione VITE_GEMINI_API_KEY às suas variáveis de ambiente.</p>
                )}
              </div>
            </div>
          )}

          {/* Analysis Results */}
          {analysis && !isAnalyzing && (
            <div className="space-y-6">
              {/* Macro Summary */}
              <GlassCard className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="p-2 space-y-1">
                  <span className="text-xs uppercase tracking-wider text-white/40">Calorias</span>
                  <p className="text-2xl font-bold">{analysis.ingredients.reduce((a,c) => a+c.calories, 0)}</p>
                </div>
                <div className="p-2 space-y-1">
                  <span className="text-xs uppercase tracking-wider text-blue-400">Proteínas</span>
                  <p className="text-2xl font-bold">{analysis.ingredients.reduce((a,c) => a+c.protein, 0)}g</p>
                </div>
                <div className="p-2 space-y-1">
                  <span className="text-xs uppercase tracking-wider text-emerald-400">Carbos</span>
                  <p className="text-2xl font-bold">{analysis.ingredients.reduce((a,c) => a+c.carbs, 0)}g</p>
                </div>
                <div className="p-2 space-y-1">
                  <span className="text-xs uppercase tracking-wider text-amber-400">Gorduras</span>
                  <p className="text-2xl font-bold">{analysis.ingredients.reduce((a,c) => a+c.fat, 0)}g</p>
                </div>
              </GlassCard>

              {/* Chart */}
              <GlassCard>
                <h3 className="font-bold mb-4 flex items-center gap-2">
                   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path></svg>
                   Distribuição de Macros
                </h3>
                <MacrosChart ingredients={analysis.ingredients} palette={currentPalette} />
              </GlassCard>

              {/* Ingredients List */}
              <GlassCard className="space-y-6">
                <div className="flex justify-between items-center">
                  <input 
                    value={analysis.name}
                    onChange={(e) => updateMealName(e.target.value)}
                    className="bg-transparent border-b border-white/10 font-bold text-xl focus:outline-none focus:border-white/30 py-1 flex-1 mr-4"
                  />
                  <button 
                    onClick={addIngredient}
                    className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  </button>
                </div>

                <div className="space-y-4">
                  {analysis.ingredients.map((ing) => (
                    <div key={ing.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-3">
                      <div className="flex justify-between items-start">
                        <input 
                          value={ing.name}
                          onChange={(e) => updateIngredient(ing.id, 'name', e.target.value)}
                          className="bg-transparent font-medium focus:outline-none border-b border-transparent focus:border-white/20"
                        />
                        <button 
                          onClick={() => removeIngredient(ing.id)}
                          className="text-red-400/50 hover:text-red-400 p-1"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-white/40 uppercase">Qtd</label>
                          <input 
                            value={ing.amount}
                            onChange={(e) => updateIngredient(ing.id, 'amount', e.target.value)}
                            className="w-full bg-white/5 rounded-lg px-2 py-1 text-sm focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-white/40 uppercase">P(g)</label>
                          <input 
                            type="number"
                            value={ing.protein}
                            onChange={(e) => updateIngredient(ing.id, 'protein', Number(e.target.value))}
                            className="w-full bg-white/5 rounded-lg px-2 py-1 text-sm focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-white/40 uppercase">C(g)</label>
                          <input 
                            type="number"
                            value={ing.carbs}
                            onChange={(e) => updateIngredient(ing.id, 'carbs', Number(e.target.value))}
                            className="w-full bg-white/5 rounded-lg px-2 py-1 text-sm focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-white/40 uppercase">G(g)</label>
                          <input 
                            type="number"
                            value={ing.fat}
                            onChange={(e) => updateIngredient(ing.id, 'fat', Number(e.target.value))}
                            className="w-full bg-white/5 rounded-lg px-2 py-1 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          )}
        </section>

        {/* Camera Modal */}
        {showCamera && (
          <Camera 
            onCapture={(data) => {
              setImage(data);
              setShowCamera(false);
              setAnalysis(null);
            }} 
            onCancel={() => setShowCamera(false)} 
          />
        )}
      </main>

      {/* Footer / App Version */}
      <footer className="fixed bottom-0 left-0 right-0 p-6 flex flex-col items-center pointer-events-none">
        <p className="text-white/20 text-xs font-medium uppercase tracking-[0.2em]">Versão do app: 0.1</p>
      </footer>
    </div>
  );
};

export default App;
