"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  Play, 
  Check, 
  X, 
  Shield,
  Link,
  User,
  Wallet,
  RefreshCw
} from "lucide-react";

type Stock = {
  id: string;
  name: string;
  symbol: string;
  exchange: string;
  instrument_token: number;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  lastTradedPrice: number;
  stopLoss?: number;
  stopLossTriggered?: boolean;
  invested?: boolean;
};

type Position = {
  tradingsymbol: string;
  exchange: string;
  product: string;
  quantity: number;
  average_price: number;
  last_price: number;
  pnl: number;
};

type Order = {
  order_id: string;
  status: string;
  tradingsymbol: string;
  transaction_type: string;
  quantity: number;
  price: number;
};

export default function ZerodhaDashboard() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isZerodhaConnected, setIsZerodhaConnected] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [tradingStatus, setTradingStatus] = useState<'idle' | 'active' | 'paused'>('idle');
  const [stopLossPercent, setStopLossPercent] = useState<number>(5);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Initialize connection
  useEffect(() => {
    // Check for authentication in URL
    const urlParams = new URLSearchParams(window.location.search);
    const authSuccess = urlParams.get('auth');
    const userIdParam = urlParams.get('userId');
    const token = localStorage.getItem('zerodha_access_token');
    
    if (authSuccess === 'success' && userIdParam) {
      setUserId(userIdParam);
      setIsZerodhaConnected(true);
      setAccessToken(token);
      connectToBackend(userIdParam, token);
    } else if (token) {
      // Try to reconnect with existing token
      setAccessToken(token);
      verifyToken(token);
    }
    
    // Initialize with sample data
    initializeStocks();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const initializeStocks = () => {
    // Initialize with your stock data (these would come from Zerodha API)
    setStocks([
      { 
        id: "1", 
        name: "Reliance Industries", 
        symbol: "RELIANCE", 
        exchange: "NSE",
        instrument_token: 738561,
        price: 2450.50, 
        change: 0, 
        changePercent: 0,
        volume: 0,
        lastTradedPrice: 2450.50
      },
      { 
        id: "2", 
        name: "Tata Consultancy", 
        symbol: "TCS", 
        exchange: "NSE",
        instrument_token: 1270657,
        price: 3250.75, 
        change: 0, 
        changePercent: 0,
        volume: 0,
        lastTradedPrice: 3250.75
      },
      { 
        id: "3", 
        name: "HDFC Bank", 
        symbol: "HDFCBANK", 
        exchange: "NSE",
        instrument_token: 340481,
        price: 1520.30, 
        change: 0, 
        changePercent: 0,
        volume: 0,
        lastTradedPrice: 1520.30
      }
    ]);
  };

  const verifyToken = async (token: string) => {
    try {
      const response = await fetch('http://localhost:4000/api/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setUserId(data.user_id);
        setIsZerodhaConnected(true);
        connectToBackend(data.user_id, token);
      } else {
        // Token invalid, clear it
        localStorage.removeItem('zerodha_access_token');
      }
    } catch (error) {
      console.error('Token verification failed:', error);
    }
  };

  const connectToBackend = (userId: string, token: string) => {
    // Connect to your backend WebSocket server using native WebSocket
    const ws = new WebSocket(`ws://localhost:4000?userId=${userId}&token=${token}`);
    wsRef.current = ws;
    
    ws.onopen = () => {
      setIsConnected(true);
      console.log('Connected to backend server');
      
      // Subscribe to market data for our stocks
      const instrumentTokens = stocks.map(stock => stock.instrument_token);
      ws.send(JSON.stringify({ 
        type: 'subscribe-market-data', 
        data: instrumentTokens 
      }));
    };
    
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'market-data':
          updateStockPrices(message.data);
          break;
        case 'order-update':
          console.log('Order update:', message.data);
          fetchOrders(); // Refresh orders when there's an update
          break;
        case 'positions-update':
          console.log('Positions update:', message.data);
          fetchPositions(); // Refresh positions
          break;
        default:
          break;
      }
    };
    
    ws.onclose = () => {
      setIsConnected(false);
      console.log('Disconnected from backend server');
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  const updateStockPrices = (data: any[]) => {
    setStocks(prevStocks => 
      prevStocks.map(stock => {
        const stockData = data.find((d: any) => d.instrument_token === stock.instrument_token);
        if (stockData) {
          const lastPrice = stockData.last_price;
          const change = lastPrice - stock.lastTradedPrice;
          const changePercent = (change / stock.lastTradedPrice) * 100;
          
          return {
            ...stock,
            price: lastPrice,
            lastTradedPrice: lastPrice,
            change: parseFloat(change.toFixed(2)),
            changePercent: parseFloat(changePercent.toFixed(2)),
            volume: stockData.volume_traded
          };
        }
        return stock;
      })
    );
  };

  const connectZerodha = async () => {
    try {
      // Redirect to your backend's Zerodha login endpoint
      window.location.href = 'http://localhost:4000/api/zerodha-login-url';
    } catch (error) {
      console.error('Failed to connect to Zerodha:', error);
    }
  };

  const disconnectZerodha = () => {
    localStorage.removeItem('zerodha_access_token');
    setAccessToken(null);
    setIsZerodhaConnected(false);
    setUserId(null);
    if (wsRef.current) {
      wsRef.current.close();
    }
    setIsConnected(false);
  };

  const fetchPositions = async () => {
    if (!accessToken) return;
    
    try {
      const response = await fetch('http://localhost:4000/api/positions', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      const data = await response.json();
      setPositions(data.net || []);
    } catch (error) {
      console.error('Failed to fetch positions:', error);
    }
  };

  const fetchOrders = async () => {
    if (!accessToken) return;
    
    try {
      const response = await fetch('http://localhost:4000/api/orders', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      const data = await response.json();
      setOrders(data || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    }
  };

  const applyStopLoss = () => {
    setStocks(prevStocks => 
      prevStocks.map(stock => ({
        ...stock,
        stopLoss: stock.price * (1 - stopLossPercent / 100),
        stopLossTriggered: false
      }))
    );
  };

  const placeOrder = async (stock: Stock, transactionType: 'BUY' | 'SELL') => {
    if (!accessToken) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:4000/api/place-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          symbol: stock.symbol,
          exchange: stock.exchange,
          transaction_type: transactionType,
          quantity: 1,
          order_type: 'MARKET',
          product: 'MIS'
        })
      });
      
      const result = await response.json();
      console.log('Order placed:', result);
      
      // Update UI
      if (transactionType === 'BUY') {
        setStocks(prevStocks => 
          prevStocks.map(s => 
            s.id === stock.id ? { ...s, invested: true } : s
          )
        );
      }
      
      // Refresh orders and positions
      setTimeout(() => {
        fetchOrders();
        fetchPositions();
      }, 1000);
    } catch (error) {
      console.error('Order placement failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startTrading = () => {
    setTradingStatus('active');
  };

  const pauseTrading = () => {
    setTradingStatus('paused');
  };

  const checkStopLossTriggers = () => {
    setStocks(prevStocks => 
      prevStocks.map(stock => {
        if (stock.stopLoss && stock.price <= stock.stopLoss && !stock.stopLossTriggered) {
          // Place sell order
          placeOrder(stock, 'SELL');
          console.log(`Stop-loss triggered for ${stock.symbol}`);
          return { ...stock, stopLossTriggered: true };
        }
        return stock;
      })
    );
  };

  // Check for stop-loss triggers whenever stocks update
  useEffect(() => {
    if (tradingStatus === 'active') {
      checkStopLossTriggers();
    }
  }, [stocks, tradingStatus]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-800 flex items-center">
                <Shield className="mr-3 text-blue-600" />
                Zerodha Automated Trader
              </h1>
              <p className="text-gray-600 mt-2">Real-time trading with stop-loss protection</p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {!isZerodhaConnected ? (
                <Button 
                  onClick={connectZerodha}
                  className="flex items-center"
                  disabled={isLoading}
                >
                  <Link className="w-4 h-4 mr-2" />
                  Connect Zerodha
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    <User className="w-3 h-3 mr-1" />
                    Connected
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={fetchPositions}
                    disabled={isLoading}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh Portfolio
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={disconnectZerodha}
                  >
                    Disconnect
                  </Button>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-4 flex flex-wrap gap-3">
            <Badge variant={isConnected ? "default" : "destructive"}>
              {isConnected ? "Live Data Connected" : "Connecting..."}
            </Badge>
            
            <Badge 
              variant={tradingStatus === 'active' ? 'default' : 'secondary'}
              className="flex items-center"
            >
              {tradingStatus === 'active' ? (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                  Trading Active
                </>
              ) : tradingStatus === 'paused' ? (
                "Trading Paused"
              ) : (
                "Ready to Start"
              )}
            </Badge>
            
            {accessToken && (
              <Badge variant="secondary">
                Token: {accessToken.substring(0, 10)}...
              </Badge>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Live Market Dashboard</CardTitle>
              <CardDescription>Real-time stock prices from Zerodha</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2">Company</th>
                      <th className="text-right py-3 px-2">Price (₹)</th>
                      <th className="text-right py-3 px-2">Change</th>
                      <th className="text-right py-3 px-2">Volume</th>
                      <th className="text-right py-3 px-2">Stop-Loss</th>
                      <th className="text-center py-3 px-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stocks.map((stock) => (
                      <tr 
                        key={stock.id} 
                        className={`border-b ${stock.stopLossTriggered ? 'bg-red-50' : ''}`}
                      >
                        <td className="py-3 px-2">
                          <div className="font-medium">{stock.name}</div>
                          <div className="text-sm text-gray-500">{stock.symbol}</div>
                        </td>
                        <td className="text-right py-3 px-2 font-mono">
                          ₹{stock.price.toFixed(2)}
                        </td>
                        <td className={`text-right py-3 px-2 font-medium ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          <div className="flex items-center justify-end">
                            {stock.change >= 0 ? (
                              <TrendingUp className="w-4 h-4 mr-1" />
                            ) : (
                              <TrendingDown className="w-4 h-4 mr-1" />
                            )}
                            {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.changePercent.toFixed(2)}%)
                          </div>
                        </td>
                        <td className="text-right py-3 px-2">
                          {stock.volume?.toLocaleString() || 'N/A'}
                        </td>
                        <td className="text-right py-3 px-2">
                          {stock.stopLoss ? (
                            <div className="flex items-center justify-end">
                              <span className="font-mono">₹{stock.stopLoss.toFixed(2)}</span>
                              {stock.stopLossTriggered && (
                                <span className="ml-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                                  Triggered
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">Not set</span>
                          )}
                        </td>
                        <td className="text-center py-3 px-2">
                          <div className="flex justify-center gap-2">
                            <Button 
                              size="sm" 
                              onClick={() => placeOrder(stock, 'BUY')}
                              disabled={!isZerodhaConnected || stock.invested || isLoading}
                            >
                              {isLoading ? 'Processing...' : 'Buy'}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => placeOrder(stock, 'SELL')}
                              disabled={!isZerodhaConnected || !stock.invested || isLoading}
                            >
                              {isLoading ? 'Processing...' : 'Sell'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-6 flex flex-wrap gap-3">
                {tradingStatus === 'active' ? (
                  <Button 
                    variant="outline" 
                    onClick={pauseTrading}
                    className="flex items-center"
                    disabled={!isZerodhaConnected}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Pause Trading
                  </Button>
                ) : (
                  <Button 
                    onClick={startTrading}
                    disabled={!isZerodhaConnected}
                    className="flex items-center"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Automated Trading
                  </Button>
                )}
                
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="50"
                    value={stopLossPercent}
                    onChange={(e) => setStopLossPercent(Number(e.target.value))}
                    className="max-w-[100px]"
                    disabled={!isZerodhaConnected}
                  />
                  <span>%</span>
                  <Button 
                    onClick={applyStopLoss}
                    variant="outline"
                    disabled={!isZerodhaConnected}
                  >
                    Apply Stop-Loss
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Portfolio Positions</CardTitle>
                <CardDescription>Your current holdings</CardDescription>
              </CardHeader>
              <CardContent>
                {positions.length > 0 ? (
                  <div className="space-y-3">
                    {positions.map((position, index) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="flex justify-between">
                          <span className="font-medium">{position.tradingsymbol}</span>
                          <span className={position.pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ₹{position.pnl.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600 mt-1">
                          <span>{position.quantity} shares</span>
                          <span>Avg: ₹{position.average_price.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Wallet className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No positions found</p>
                    <p className="text-sm mt-1">Connect Zerodha to view your portfolio</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>Your latest trading activity</CardDescription>
              </CardHeader>
              <CardContent>
                {orders.length > 0 ? (
                  <div className="space-y-3">
                    {orders.slice(0, 5).map((order, index) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="flex justify-between">
                          <span className="font-medium">{order.tradingsymbol}</span>
                          <Badge 
                            variant={
                              order.status === 'COMPLETE' ? 'default' : 
                              order.status === 'REJECTED' ? 'destructive' : 'secondary'
                            }
                          >
                            {order.status}
                          </Badge>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600 mt-1">
                          <span>{order.transaction_type} {order.quantity}</span>
                          <span>₹{order.price.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <RefreshCw className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No recent orders</p>
                    <p className="text-sm mt-1">Place an order to see activity</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Connection Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <span>Real-Time Data</span>
                    <Badge variant={isConnected ? "default" : "destructive"}>
                      {isConnected ? "Connected" : "Disconnected"}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span>Zerodha API</span>
                    <Badge variant={isZerodhaConnected ? "default" : "destructive"}>
                      {isZerodhaConnected ? "Connected" : "Disconnected"}
                    </Badge>
                  </div>
                  
                  {userId && (
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <span>User ID</span>
                      <Badge variant="secondary">
                        {userId.substring(0, 8)}...
                      </Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Trading Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg text-center">
                <div className="text-2xl font-bold">{stocks.length}</div>
                <div className="text-sm text-gray-600">Total Stocks</div>
              </div>
              <div className="p-4 bg-green-50 rounded-lg text-center">
                <div className="text-2xl font-bold">
                  {stocks.filter(s => s.invested).length}
                </div>
                <div className="text-sm text-gray-600">Invested Stocks</div>
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg text-center">
                <div className="text-2xl font-bold">
                  {stocks.filter(s => s.stopLoss).length}
                </div>
                <div className="text-sm text-gray-600">Stop-Loss Set</div>
              </div>
              <div className="p-4 bg-red-50 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600">
                  {stocks.filter(s => s.stopLossTriggered).length}
                </div>
                <div className="text-sm text-gray-600">Stop-Loss Triggered</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="text-blue-600 font-bold mb-2 flex items-center">
                  <Link className="w-4 h-4 mr-2" />
                  Connect to Zerodha
                </div>
                <p className="text-sm text-gray-600">
                  Securely connect your Zerodha account to access real market data and place trades.
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="text-green-600 font-bold mb-2 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Real-Time Monitoring
                </div>
                <p className="text-sm text-gray-600">
                  Monitor stock prices in real-time with automatic stop-loss protection.
                </p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <div className="text-red-600 font-bold mb-2 flex items-center">
                  <Shield className="w-4 h-4 mr-2" />
                  Automated Protection
                </div>
                <p className="text-sm text-gray-600">
                  Automatically sell stocks when they hit your stop-loss threshold to limit losses.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

