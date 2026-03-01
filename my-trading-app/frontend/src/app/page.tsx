"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { 
  Search, Activity, X, PieChart, Landmark, Briefcase, 
  LogIn, LogOut, Send, Zap, Play, Pause 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Stock = {
  id: string; 
  name: string; 
  symbol: string; 
  instrument_token: number;
  price: number; 
  change: number; 
  lastTradedPrice: number;
};

export default function ZerodhaDashboard() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const filteredStocks = useMemo(() => 
    stocks.filter(s => s.symbol.toLowerCase().includes(searchQuery.toLowerCase())), 
    [stocks, searchQuery]
  );

  const connectToBackend = useCallback((uid: string) => {
    if (wsRef.current) wsRef.current.close();
    const ws = new WebSocket(`ws://localhost:4000?userId=${uid}`);
    ws.onopen = () => setIsConnected(true);
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'market-data') {
        setStocks(prev => prev.map(s => {
          const d = msg.data.find((x: any) => x.instrument_token === s.instrument_token);
          return d ? { ...s, price: d.last_price, change: d.last_price - s.lastTradedPrice } : s;
        }));
      }
    };
    ws.onclose = () => setIsConnected(false);
    wsRef.current = ws;
  }, [stocks.length]);

  const handleKiteLogin = () => {
    window.location.href = 'http://localhost:4000/api/zerodha-login-url';
  };

  const handleLogout = () => {
    if (wsRef.current) wsRef.current.close();
    setUserId(null);
    setIsConnected(false);
    window.history.pushState({}, document.title, window.location.pathname);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const uid = urlParams.get('userId');
    if (uid && !userId) {
      setUserId(uid);
      connectToBackend(uid);
    }
    if (stocks.length === 0) {
      setStocks([
        { id: "1", name: "HDFC Bank", symbol: "HDFCBANK", instrument_token: 340481, price: 887.40, lastTradedPrice: 898.85, change: -11.45 },
        { id: "2", name: "Infosys", symbol: "INFY", instrument_token: 408065, price: 1300.10, lastTradedPrice: 1289.10, change: 11.00 },
        { id: "3", name: "TCS", symbol: "TCS", instrument_token: 1270657, price: 2636.40, lastTradedPrice: 2647.70, change: -11.30 },
        { id: "4", name: "ONGC", symbol: "ONGC", instrument_token: 633601, price: 279.70, lastTradedPrice: 280.10, change: -0.40 }
      ]);
    }
  }, [connectToBackend, userId, stocks.length]);

  return (
    <div className="flex h-screen bg-[#fbfcfd] text-[#444] font-sans overflow-hidden">
      
      {/* SIDEBAR: Stocks Left, Price Right */}
      <aside className="w-[360px] border-r border-[#eee] bg-white flex flex-col shadow-sm shrink-0">
        <div className="p-3 border-b border-[#eee]">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded border border-slate-100">
            <Search size={14} className="text-slate-400" />
            <input 
              type="text" 
              placeholder="Search stocks..." 
              className="flex-1 text-xs outline-none bg-transparent"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredStocks.map((stock) => (
            <div key={stock.id} className="group flex items-center justify-between px-4 py-4 border-b border-[#eee] hover:bg-slate-50 cursor-pointer transition-all h-[65px]">
              {/* STOCK NAME (LEFT) */}
              <div className="flex flex-col">
                <span className={`text-sm font-semibold ${stock.change >= 0 ? 'text-[#4caf50]' : 'text-[#ff5722]'}`}>
                  {stock.symbol}
                </span>
                <span className="text-[10px] text-slate-400">NSE</span>
              </div>
              
              {/* PRICE (EXACT RIGHT) */}
              <div className="flex items-center gap-6 group-hover:hidden ml-auto">
                <span className="text-[11px] text-slate-400">
                  {stock.change > 0 ? '+' : ''}{stock.change.toFixed(2)}
                </span>
                <span className={`text-sm font-medium w-20 text-right ${stock.change >= 0 ? 'text-[#4caf50]' : 'text-[#ff5722]'}`}>
                  {stock.price.toFixed(2)}
                </span>
              </div>

              {/* ACTION BUTTONS (HOVER) */}
              <div className="hidden group-hover:flex items-center gap-1 ml-auto">
                <Button variant="fly" size="compact" className="bg-[#4184f3]" onClick={() => console.log("B")}>
                  <div className="svg-wrapper"><Send size={10} fill="white"/></div>
                  <span>B</span>
                </Button>
                <Button variant="fly" size="compact" className="bg-[#ff5722]" onClick={() => console.log("S")}>
                  <div className="svg-wrapper"><X size={10}/></div>
                  <span>S</span>
                </Button>
                <Button variant="outline" size="compact" className="h-8 w-8 border-[#eee]"><Activity size={14}/></Button>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* TOP NAVIGATION: LINKS LEFT, LOGIN/USER RIGHT */}
        <nav className="h-14 border-b border-[#eee] bg-white flex items-center justify-between px-8 shadow-sm shrink-0">
          
          {/* LEFT: Navigation Links */}
          <div className="flex items-center gap-8 text-[13px] text-[#666] h-full">
            <span className="text-[#ff5722] font-medium border-b-2 border-[#ff5722] h-full flex items-center cursor-pointer">Dashboard</span>
            <span className="hover:text-[#ff5722] cursor-pointer">Orders</span>
            <span className="hover:text-[#ff5722] cursor-pointer">Holdings</span>
            <span className="hover:text-[#ff5722] cursor-pointer">Positions</span>
            <span className="hover:text-[#ff5722] cursor-pointer">Funds</span>
          </div>
          
          {/* RIGHT: Login or User Info */}
          <div className="flex items-center gap-4">
            {!userId ? (
              <Button 
                variant="fly" 
                size="compact" 
                className="bg-[#ff5722] px-6 h-9"
                onClick={handleKiteLogin}
              >
                <div className="svg-wrapper"><LogIn size={16} /></div>
                <span>LOGIN TO KITE</span>
              </Button>
            ) : (
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold ${isConnected ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                  {isConnected ? "CONNECTED" : "OFFLINE"}
                </div>
                <div className="flex items-center gap-2 border-l pl-4 border-slate-100">
                  <Badge variant="outline" className="text-[11px] font-mono bg-slate-50">{userId}</Badge>
                  <Button variant="ghost" size="compact" className="text-slate-400 hover:text-red-500" onClick={handleLogout}>
                    <LogOut size={16} />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* DASHBOARD CONTENT */}
        <div className="p-10 flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 gap-24 border-t border-slate-100 pt-10">
            {/* Equity */}
            <section>
              <div className="flex items-center gap-2 text-slate-400 mb-8 font-medium">
                <PieChart size={20} /> <span className="text-lg font-normal">Equity</span>
              </div>
              <div className="flex items-baseline gap-12">
                <span className="text-6xl font-extralight text-slate-800 tracking-tighter">-1.2</span>
                <div className="text-[12px] text-slate-400 space-y-2">
                  <p>Margins used <span className="text-slate-900 font-bold ml-2">0</span></p>
                  <p>Opening balance <span className="text-slate-900 font-bold ml-2">-1.2</span></p>
                </div>
              </div>
            </section>

            {/* Commodity */}
            <section>
              <div className="flex items-center gap-2 text-slate-400 mb-8 font-medium">
                <Landmark size={20} /> <span className="text-lg font-normal">Commodity</span>
              </div>
              <div className="flex items-baseline gap-12">
                <span className="text-6xl font-extralight text-slate-800 tracking-tighter">0</span>
                <div className="text-[12px] text-slate-400 space-y-2">
                  <p>Margins used <span className="text-slate-900 font-bold ml-2">0</span></p>
                  <p>Margin available <span className="text-slate-900 font-bold ml-2">0</span></p>
                </div>
              </div>
            </section>
          </div>

          {/* Holdings State */}
          <div className="mt-20 text-center pt-20 border-t border-slate-50">
            <Briefcase size={80} className="mx-auto text-slate-100 mb-6" />
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              You don't have any stocks in your holdings yet.
            </p>
            <Button variant="fly" className="mt-10 bg-[#4184f3] h-14 px-12 rounded-sm text-lg shadow-lg shadow-blue-100/50">
               <div className="svg-wrapper"><Zap size={20} fill="white"/></div>
               <span>Start investing</span>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
