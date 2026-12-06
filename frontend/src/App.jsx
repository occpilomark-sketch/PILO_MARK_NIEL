import { useEffect, useState } from 'react'
import { api } from './api.js'

const isStaging = window.location.hostname.includes('-dev.')

const DEMO_ACCOUNTS = [
  { role: 'Admin / Auctioneer', email: 'admin@subastalumina.org', password: 'Password@123' },
  { role: 'Bidder (Maria)', email: 'maria.bidder@example.com', password: 'Password@123' },
  { role: 'Bidder (Juan)', email: 'juan.bidder@example.com', password: 'Password@123' },
]

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('subasta_user')
    return saved ? JSON.parse(saved) : null
  })

  // Login state
  const [email, setEmail] = useState('admin@subastalumina.org')
  const [password, setPassword] = useState('Password@123')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  // Dashboard data
  const [items, setItems] = useState([])
  const [bids, setBids] = useState([])
  const [winners, setWinners] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  // Create Item form (Admin)
  const [newItem, setNewItem] = useState({
    title: '',
    description: '',
    starting_price: '',
    min_increment: '50',
    closing_time: '',
  })

  // Edit Item state (Admin)
  const [editingItem, setEditingItem] = useState(null)

  // Bid amounts per item_id
  const [bidInputs, setBidInputs] = useState({})

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    try {
      const loggedInUser = await api.post('login.php', { email, password })
      setUser(loggedInUser)
      localStorage.setItem('subasta_user', JSON.stringify(loggedInUser))
    } catch (err) {
      setAuthError(err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  function handleLogout() {
    setUser(null)
    localStorage.removeItem('subasta_user')
    setMessage({ type: '', text: '' })
  }

  function fillDemo(acc) {
    setEmail(acc.email)
    setPassword(acc.password)
    setAuthError('')
  }

  async function loadAll() {
    setLoading(true)
    try {
      const [itemsData, bidsData, winnersData] = await Promise.all([
        api.get('items.php'),
        api.get('bids.php'),
        api.get('winners.php'),
      ])
      setItems(Array.isArray(itemsData) ? itemsData : [])
      setBids(Array.isArray(bidsData) ? bidsData : [])
      setWinners(Array.isArray(winnersData) ? winnersData : [])
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) loadAll()
  }, [user])

  async function handleCreateItem(e) {
    e.preventDefault()
    setMessage({ type: '', text: '' })
    try {
      const closingFormatted = newItem.closing_time
        ? newItem.closing_time.replace('T', ' ') + ':00'
        : undefined
      await api.post('items.php', {
        title: newItem.title,
        description: newItem.description,
        starting_price: parseFloat(newItem.starting_price),
        min_increment: parseFloat(newItem.min_increment || 50),
        closing_time: closingFormatted,
        donor_id: user.id,
        status: 'open',
      })
      setNewItem({ title: '', description: '', starting_price: '', min_increment: '50', closing_time: '' })
      setMessage({ type: 'success', text: 'Auction item created successfully.' })
      loadAll()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  async function handleUpdateItem(e) {
    e.preventDefault()
    setMessage({ type: '', text: '' })
    try {
      await api.put(`items.php?id=${editingItem.id}`, {
        title: editingItem.title,
        description: editingItem.description,
        status: editingItem.status,
      })
      setEditingItem(null)
      setMessage({ type: 'success', text: 'Auction item updated.' })
      loadAll()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  async function handleDeleteItem(id) {
    if (!confirm('Delete this auction item?')) return
    setMessage({ type: '', text: '' })
    try {
      await api.del(`items.php?id=${id}`)
      setMessage({ type: 'success', text: 'Auction item deleted.' })
      loadAll()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  async function handlePlaceBid(itemId) {
    setMessage({ type: '', text: '' })
    const amount = parseFloat(bidInputs[itemId])
    if (!amount || amount <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid bid amount.' })
      return
    }
    try {
      await api.post('bids.php', {
        item_id: itemId,
        bidder_id: user.id,
        bid_amount: amount,
      })
      setBidInputs((prev) => ({ ...prev, [itemId]: '' }))
      setMessage({ type: 'success', text: `Bid of ₱${amount.toLocaleString()} placed successfully!` })
      loadAll()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  async function handleDeclareWinner(itemId) {
    if (!confirm('Close this auction and declare the highest valid bidder as winner?')) return
    setMessage({ type: '', text: '' })
    try {
      const res = await api.post('winners.php', {
        item_id: itemId,
        declared_by: user.id,
      })
      setMessage({
        type: 'success',
        text: `Winner declared (Bidder #${res.bidder_id}) with winning bid ₱${res.winning_bid}!`,
      })
      loadAll()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <main className="auth-wrap">
        {isStaging && <div className="staging">STAGING: dev branch preview</div>}
        <div className="card auth-card">
          <h1>SubastaLumina</h1>
          <p className="muted">Charity Online Auction &amp; Bidding Management System</p>

          <form onSubmit={handleLogin} className="stack">
            <label>
              Email Address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {authError && <p className="error">{authError}</p>}
            <button type="submit" disabled={authLoading}>
              {authLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="demo-box">
            <strong>Demo Credentials (Click to auto-fill):</strong>
            <ul>
              {DEMO_ACCOUNTS.map((acc) => (
                <li key={acc.email} onClick={() => fillDemo(acc)} className="demo-item">
                  <span><b>{acc.role}:</b> {acc.email}</span>
                  <code>{acc.password}</code>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    )
  }

  // MAIN AUCTION DASHBOARD
  return (
    <main className="wrap">
      {isStaging && <div className="staging">STAGING: dev branch preview</div>}

      <header className="topbar">
        <div>
          <h1>SubastaLumina</h1>
          <p className="muted">
            Logged in as <strong>{user.full_name}</strong> ({user.role.toUpperCase()})
          </p>
        </div>
        <button className="ghost" onClick={handleLogout}>Logout</button>
      </header>

      {message.text && (
        <div className={message.type === 'error' ? 'alert error-box' : 'alert success-box'}>
          {message.text}
        </div>
      )}

      {/* ADMIN: CREATE NEW AUCTION ITEM */}
      {user.role === 'admin' && (
        <section className="card">
          <h2>Create Auction Item</h2>
          <form onSubmit={handleCreateItem} className="grid-form">
            <input
              placeholder="Item Title (e.g., Vintage Watch)"
              value={newItem.title}
              onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Starting Price (₱)"
              value={newItem.starting_price}
              onChange={(e) => setNewItem({ ...newItem, starting_price: e.target.value })}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Min Increment (₱)"
              value={newItem.min_increment}
              onChange={(e) => setNewItem({ ...newItem, min_increment: e.target.value })}
              required
            />
            <input
              type="datetime-local"
              value={newItem.closing_time}
              onChange={(e) => setNewItem({ ...newItem, closing_time: e.target.value })}
            />
            <textarea
              placeholder="Item Description"
              className="full-span"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              required
            />
            <button type="submit" className="full-span">+ Add Auction Item</button>
          </form>
        </section>
      )}

      {/* AUCTION ITEMS LIST */}
      <section className="section">
        <h2>Auction Items ({items.length})</h2>
        {loading ? (
          <p className="muted">Loading auction data...</p>
        ) : (
          <div className="items-grid">
            {items.map((item) => {
              const currentHighest = parseFloat(item.current_highest_bid || 0)
              const starting = parseFloat(item.starting_price || 0)
              const increment = parseFloat(item.min_increment || 50)
              const minNextBid = currentHighest > 0 ? currentHighest + increment : starting
              const itemBids = bids.filter((b) => Number(b.item_id) === Number(item.id))
              const itemWinner = winners.find((w) => Number(w.item_id) === Number(item.id))

              return (
                <article key={item.id} className="card item-card">
                  {editingItem?.id === item.id ? (
                    <form onSubmit={handleUpdateItem} className="stack">
                      <input
                        value={editingItem.title}
                        onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                        required
                      />
                      <textarea
                        value={editingItem.description}
                        onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                      />
                      <select
                        value={editingItem.status}
                        onChange={(e) => setEditingItem({ ...editingItem, status: e.target.value })}
                      >
                        <option value="open">open</option>
                        <option value="closed">closed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                      <div className="row">
                        <button type="submit">Save</button>
                        <button type="button" className="ghost" onClick={() => setEditingItem(null)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="item-header">
                        <h3>{item.title}</h3>
                        <span className={`badge ${item.status}`}>{item.status}</span>
                      </div>
                      <p className="muted">{item.description}</p>

                      <div className="stats">
                        <div>
                          <small>Starting Price</small>
                          <strong>₱{starting.toLocaleString()}</strong>
                        </div>
                        <div>
                          <small>Current Highest</small>
                          <strong>₱{currentHighest.toLocaleString()}</strong>
                        </div>
                        <div>
                          <small>Min Next Bid</small>
                          <strong>₱{minNextBid.toLocaleString()}</strong>
                        </div>
                      </div>

                      {itemWinner && (
                        <div className="winner-banner">
                          🏆 Winner Declared: Bidder #{itemWinner.bidder_id} — ₱{parseFloat(itemWinner.winning_bid).toLocaleString()}
                        </div>
                      )}

                      {/* BIDDING FORM (OPEN ITEMS) */}
                      {item.status === 'open' && (
                        <div className="row bid-row">
                          <input
                            type="number"
                            step="0.01"
                            min={minNextBid}
                            placeholder={`Min ₱${minNextBid}`}
                            value={bidInputs[item.id] || ''}
                            onChange={(e) => setBidInputs({ ...bidInputs, [item.id]: e.target.value })}
                          />
                          <button onClick={() => handlePlaceBid(item.id)}>Place Bid</button>
                        </div>
                      )}

                      {/* RECENT BIDS FOR THIS ITEM */}
                      <div className="bid-history">
                        <small>Recent Bids ({itemBids.length}):</small>
                        {itemBids.length === 0 ? (
                          <p className="muted small-text">No bids yet.</p>
                        ) : (
                          <ul>
                            {itemBids.slice(0, 3).map((b) => (
                              <li key={b.id}>
                                Bidder #{b.bidder_id}: <strong>₱{parseFloat(b.bid_amount).toLocaleString()}</strong>{' '}
                                <span className={`tag ${b.status}`}>{b.status}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* ADMIN CONTROLS */}
                      {user.role === 'admin' && (
                        <div className="admin-actions">
                          {item.status === 'open' && (
                            <button className="success-btn" onClick={() => handleDeclareWinner(item.id)}>
                              Declare Winner
                            </button>
                          )}
                          <button className="ghost" onClick={() => setEditingItem(item)}>Edit</button>
                          <button className="ghost danger" onClick={() => handleDeleteItem(item.id)}>Delete</button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}