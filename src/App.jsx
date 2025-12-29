import { useState, useCallback } from 'react'
import './App.css'

const DEFAULT_DOMAIN = `{
  "name": "MyDApp",
  "version": "1",
  "chainId": 1,
  "verifyingContract": "0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC"
}`

const DEFAULT_TYPES = `{
  "Person": [
    { "name": "name", "type": "string" },
    { "name": "wallet", "type": "address" }
  ],
  "Mail": [
    { "name": "from", "type": "Person" },
    { "name": "to", "type": "Person" },
    { "name": "contents", "type": "string" }
  ]
}`

const DEFAULT_MESSAGE = `{
  "from": {
    "name": "Alice",
    "wallet": "0xCD2a3d9F938E13CD947Ec05AbC7FE734Df8DD826"
  },
  "to": {
    "name": "Bob",
    "wallet": "0xbBbBBBBbbBBBbbbBbbBbbbbBBbBbbbbBbBbbBBbB"
  },
  "contents": "Hello, Bob!"
}`

const DEFAULT_PRIMARY_TYPE = "Mail"

function App() {
  const [account, setAccount] = useState(null)
  const [chainId, setChainId] = useState(null)
  const [domain, setDomain] = useState(DEFAULT_DOMAIN)
  const [types, setTypes] = useState(DEFAULT_TYPES)
  const [primaryType, setPrimaryType] = useState(DEFAULT_PRIMARY_TYPE)
  const [message, setMessage] = useState(DEFAULT_MESSAGE)
  const [signature, setSignature] = useState('')
  const [error, setError] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [isSigning, setIsSigning] = useState(false)

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setError('No wallet provider found. Please install MetaMask or another Web3 wallet.')
      return
    }

    setIsConnecting(true)
    setError('')

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      })

      const chainIdHex = await window.ethereum.request({
        method: 'eth_chainId'
      })

      setAccount(accounts[0])
      setChainId(parseInt(chainIdHex, 16))

      window.ethereum.on('accountsChanged', (accounts) => {
        setAccount(accounts[0] || null)
        setSignature('')
      })

      window.ethereum.on('chainChanged', (chainIdHex) => {
        setChainId(parseInt(chainIdHex, 16))
        setSignature('')
      })
    } catch (err) {
      setError(err.message || 'Failed to connect wallet')
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const disconnectWallet = useCallback(() => {
    setAccount(null)
    setChainId(null)
    setSignature('')
    setError('')
  }, [])

  const signMessage = useCallback(async () => {
    if (!account) {
      setError('Please connect your wallet first')
      return
    }

    setIsSigning(true)
    setError('')
    setSignature('')

    try {
      const domainObj = JSON.parse(domain)
      const typesObj = JSON.parse(types)
      const messageObj = JSON.parse(message)

      const typedData = {
        types: {
          EIP712Domain: [
            { name: "name", type: "string" },
            { name: "version", type: "string" },
            { name: "chainId", type: "uint256" },
            { name: "verifyingContract", type: "address" }
          ],
          ...typesObj
        },
        primaryType,
        domain: domainObj,
        message: messageObj
      }

      const sig = await window.ethereum.request({
        method: 'eth_signTypedData_v4',
        params: [account, JSON.stringify(typedData)]
      })

      setSignature(sig)
    } catch (err) {
      if (err.code === 4001) {
        setError('Signature request was rejected')
      } else {
        setError(err.message || 'Failed to sign message')
      }
    } finally {
      setIsSigning(false)
    }
  }, [account, domain, types, primaryType, message])

  const copyToClipboard = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [])

  const formatAddress = (addr) => {
    if (!addr) return ''
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const getNetworkName = (id) => {
    const networks = {
      1: 'Ethereum Mainnet',
      5: 'Goerli Testnet',
      11155111: 'Sepolia Testnet',
      137: 'Polygon',
      80001: 'Mumbai Testnet',
      42161: 'Arbitrum One',
      10: 'Optimism',
      56: 'BNB Chain',
      43114: 'Avalanche',
      8453: 'Base',
    }
    return networks[id] || `Chain ID: ${id}`
  }

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <div className="logo">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h1>EIP-712 Signer</h1>
          </div>
          <p className="subtitle">Sign typed structured data with your Ethereum wallet</p>
        </header>

        <div className="wallet-section">
          {!account ? (
            <button
              className="connect-btn"
              onClick={connectWallet}
              disabled={isConnecting}
            >
              {isConnecting ? (
                <>
                  <span className="spinner"></span>
                  Connecting...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 7H5C3.89543 7 3 7.89543 3 9V18C3 19.1046 3.89543 20 5 20H19C20.1046 20 21 19.1046 21 18V9C21 7.89543 20.1046 7 19 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M16 14C16 14.5523 15.5523 15 15 15C14.4477 15 14 14.5523 14 14C14 13.4477 14.4477 13 15 13C15.5523 13 16 13.4477 16 14Z" fill="currentColor"/>
                    <path d="M3 9L12 2L21 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Connect Wallet
                </>
              )}
            </button>
          ) : (
            <div className="wallet-info">
              <div className="wallet-details">
                <div className="wallet-address" onClick={() => copyToClipboard(account)}>
                  <span className="address-label">Connected</span>
                  <span className="address-value">{formatAddress(account)}</span>
                  <svg className="copy-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                    <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                </div>
                <div className="network-badge">
                  <span className="network-dot"></span>
                  {getNetworkName(chainId)}
                </div>
              </div>
              <button className="disconnect-btn" onClick={disconnectWallet}>
                Disconnect
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="error-message">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 8V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="12" cy="16" r="1" fill="currentColor"/>
            </svg>
            {error}
          </div>
        )}

        <div className="form-grid">
          <div className="form-group">
            <label>
              <span className="label-text">Domain</span>
              <span className="label-hint">EIP-712 domain separator</span>
            </label>
            <textarea
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Enter domain JSON..."
              spellCheck="false"
            />
          </div>

          <div className="form-group">
            <label>
              <span className="label-text">Types</span>
              <span className="label-hint">Type definitions (excluding EIP712Domain)</span>
            </label>
            <textarea
              value={types}
              onChange={(e) => setTypes(e.target.value)}
              placeholder="Enter types JSON..."
              spellCheck="false"
            />
          </div>

          <div className="form-group full-width">
            <label>
              <span className="label-text">Primary Type</span>
              <span className="label-hint">The main type being signed</span>
            </label>
            <input
              type="text"
              value={primaryType}
              onChange={(e) => setPrimaryType(e.target.value)}
              placeholder="e.g., Mail, Order, Permit"
            />
          </div>

          <div className="form-group full-width">
            <label>
              <span className="label-text">Message</span>
              <span className="label-hint">The structured data to sign</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter message JSON..."
              className="message-textarea"
              spellCheck="false"
            />
          </div>
        </div>

        <button
          className="sign-btn"
          onClick={signMessage}
          disabled={!account || isSigning}
        >
          {isSigning ? (
            <>
              <span className="spinner"></span>
              Signing...
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 17L15 12L10 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M15 12H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Sign Message
            </>
          )}
        </button>

        {signature && (
          <div className="signature-section">
            <div className="signature-header">
              <h3>Signature</h3>
              <button
                className="copy-btn"
                onClick={() => copyToClipboard(signature)}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                  <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Copy
              </button>
            </div>
            <div className="signature-value">
              {signature}
            </div>
            <div className="signature-breakdown">
              <div className="sig-part">
                <span className="sig-label">r</span>
                <span className="sig-value">{signature.slice(0, 66)}</span>
              </div>
              <div className="sig-part">
                <span className="sig-label">s</span>
                <span className="sig-value">0x{signature.slice(66, 130)}</span>
              </div>
              <div className="sig-part">
                <span className="sig-label">v</span>
                <span className="sig-value">0x{signature.slice(130)}</span>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">
          <p>EIP-712 defines a standard for hashing and signing typed structured data</p>
        </footer>
      </div>
    </div>
  )
}

export default App
