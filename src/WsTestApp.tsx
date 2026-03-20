import { useEffect, useMemo, useRef, useState } from 'react'
import './WsTestApp.css'

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'
type LogDirection = 'client->server' | 'server->client' | 'system'

type WsLogItem = {
  id: string
  time: string
  direction: LogDirection
  message: string
}

function nowTime() {
  return new Date().toLocaleTimeString()
}

export default function WsTestApp() {
  const [wsAddress, setWsAddress] = useState('ws://localhost:8080/ws')
  const [connectionState, setConnectionState] =
    useState<ConnectionState>('disconnected')
  const [ws, setWs] = useState<WebSocket | null>(null)
  const [payload, setPayload] = useState('')
  const [logs, setLogs] = useState<WsLogItem[]>([])

  const logEndRef = useRef<HTMLDivElement | null>(null)

  const canConnect = useMemo(() => {
    return connectionState === 'disconnected' || connectionState === 'error'
  }, [connectionState])

  const canDisconnect = useMemo(() => {
    return connectionState === 'connecting' || connectionState === 'connected'
  }, [connectionState])

  const canSend = useMemo(() => {
    return connectionState === 'connected' && payload.trim().length > 0
  }, [connectionState, payload])

  const addLog = (direction: LogDirection, message: string) => {
    const item: WsLogItem = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      time: nowTime(),
      direction,
      message,
    }
    setLogs((prev) => [...prev, item])
  }

  const connect = () => {
    const url = wsAddress.trim()
    if (!url) return

    // If there's an existing socket, close it first.
    try {
      ws?.close()
    } catch {
      // ignore
    }

    setConnectionState('connecting')

    const socket = new WebSocket(url)
    socket.onopen = () => {
      setConnectionState('connected')
      addLog('system', `Connected: ${url}`)
    }
    socket.onmessage = (event) => {
      let text = ''
      if (typeof event.data === 'string') text = event.data
      else text = JSON.stringify(event.data)
      addLog('server->client', text)
    }
    socket.onerror = () => {
      setConnectionState('error')
      addLog('system', 'WebSocket error')
    }
    socket.onclose = (event) => {
      setConnectionState('disconnected')
      const reason = event.reason ? `, reason: ${event.reason}` : ''
      addLog('system', `Disconnected (code: ${event.code}${reason})`)
      setWs(null)
    }

    setWs(socket)
  }

  const disconnect = () => {
    try {
      ws?.close()
    } catch {
      // ignore
    }
  }

  const send = () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    const text = payload
    ws.send(text)
    addLog('client->server', text)
  }

  useEffect(() => {
    return () => {
      // Cleanup on unmount to avoid leaked connections.
      try {
        ws?.close()
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [logs.length])

  return (
    <div className="wsTestApp">
      <div className="wsLayout">
        <aside className="wsLeft">
          <h2 className="wsTitle">WebSocket 测试</h2>

          <div className="wsGroup">
            <label className="wsLabel" htmlFor="wsAddress">
              WebSocket 服务端地址
            </label>
            <input
              id="wsAddress"
              className="wsInput"
              value={wsAddress}
              onChange={(e) => setWsAddress(e.target.value)}
              placeholder="ws://localhost:8080/ws"
            />
          </div>

          <div className="wsButtons">
            <button
              className="wsBtn wsBtnPrimary"
              onClick={connect}
              disabled={!canConnect}
            >
              连接
            </button>
            <button className="wsBtn" onClick={disconnect} disabled={!canDisconnect}>
              断开
            </button>
          </div>

          <div className="wsStatus">
            <span className="wsStatusKey">状态：</span>
            <span
              className={
                'wsStatusValue ' +
                (connectionState === 'connected'
                  ? 'wsStatusOk'
                  : connectionState === 'error'
                    ? 'wsStatusErr'
                    : '')
              }
            >
              {connectionState}
            </span>
          </div>

          <div className="wsGroup">
            <label className="wsLabel" htmlFor="wsPayload">
              要发送的内容
            </label>
            <textarea
              id="wsPayload"
              className="wsTextarea"
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              placeholder="请输入要传输的数据..."
              rows={5}
            />
          </div>

          <div className="wsButtons">
            <button
              className="wsBtn wsBtnPrimary wsBtnFull"
              onClick={send}
              disabled={!canSend}
              title={
                connectionState !== 'connected'
                  ? '请先连接'
                  : payload.trim().length === 0
                    ? '请输入要发送的内容'
                    : ''
              }
            >
              发送
            </button>
          </div>
        </aside>

        <main className="wsRight">
          <div className="wsRightHeader">消息窗口（前端/服务器通信）</div>

          <div className="wsLog" role="log" aria-live="polite">
            {logs.length === 0 ? (
              <div className="wsLogEmpty">暂无消息，请先连接并发送数据。</div>
            ) : (
              logs.map((item) => (
                <div
                  key={item.id}
                  className={
                    'wsLogRow ' +
                    (item.direction === 'client->server'
                      ? 'wsLogOut'
                      : item.direction === 'server->client'
                        ? 'wsLogIn'
                        : 'wsLogSystem')
                  }
                >
                  <div className="wsLogTime">{item.time}</div>
                  <div className="wsLogDirection">
                    {item.direction === 'client->server'
                      ? '前端 -> 服务器'
                      : item.direction === 'server->client'
                        ? '服务器 -> 前端'
                        : '系统'}
                  </div>
                  <div className="wsLogMessage">{item.message}</div>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>
        </main>
      </div>
    </div>
  )
}

