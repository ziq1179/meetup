import { useState } from 'react'
import InstallPrompt from './InstallPrompt'
import { trackEvent } from '../lib/telemetry'

interface MeetingSetupProps {
  onJoin: (roomName: string, userName: string, audioOnly: boolean) => void
  initialRoomName?: string
}

const LAST_ROOM_KEY = 'meetup:last-room'
const LAST_NAME_KEY = 'meetup:last-name'
const LAST_LINK_KEY = 'meetup:last-link'

function readStored(key: string): string {
  try {
    return window.localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable in private mode — joining still works.
  }
}

export default function MeetingSetup({ onJoin, initialRoomName = '' }: MeetingSetupProps) {
  const lastRoom = readStored(LAST_ROOM_KEY)
  const lastName = readStored(LAST_NAME_KEY)
  const lastLink = readStored(LAST_LINK_KEY)

  // An invite link in the URL takes priority; otherwise restore the last room.
  const [roomName, setRoomName] = useState(initialRoomName || lastRoom)
  const [userName, setUserName] = useState(lastName)
  const [audioOnly, setAudioOnly] = useState(false)
  const [copied, setCopied] = useState(false)

  const generateRoomName = () => {
    // 16 random characters (~80 bits) from a cryptographic source, so room
    // names cannot be guessed or predicted. Ambiguous characters are left out.
    const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789'
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const id = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
    setRoomName(id.match(/.{4}/g)!.join('-'))
    trackEvent('room_generated')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (roomName.trim() && userName.trim()) {
      const cleanRoom = roomName.trim()
      const cleanName = userName.trim()
      const link = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(cleanRoom)}`
      writeStored(LAST_ROOM_KEY, cleanRoom)
      writeStored(LAST_NAME_KEY, cleanName)
      writeStored(LAST_LINK_KEY, link)
      onJoin(cleanRoom, cleanName, audioOnly)
    }
  }

  const rejoinLast = () => {
    if (!lastRoom) return
    const name = userName.trim() || lastName
    if (!name) {
      document.getElementById('userName')?.focus()
      return
    }
    trackEvent('rejoin_last_meeting')
    onJoin(lastRoom, name, audioOnly)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-4" style={{ minHeight: '100dvh', paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))', paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))', paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}>
      <div className="bg-white rounded-2xl shadow-2xl p-5 sm:p-8 w-full max-w-md">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-4xl font-bold text-primary-700 mb-2">Meetup</h1>
          <p className="text-gray-600">Start or join a video meeting</p>
        </div>

        {lastLink && lastRoom !== initialRoomName && (
          <div className="mb-5 rounded-lg border border-primary-200 bg-primary-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary-700">Last meeting</p>
                <p className="truncate text-xs text-gray-600" title={lastLink}>{lastRoom}</p>
              </div>
              <button
                type="button"
                onClick={rejoinLast}
                className="shrink-0 min-h-[44px] rounded-full bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Rejoin
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
          <div>
            <label htmlFor="userName" className="block text-sm font-medium text-gray-700 mb-2">
              Your Name
            </label>
            <input
              id="userName"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
              required
            />
          </div>

          <div>
            <label htmlFor="roomName" className="block text-sm font-medium text-gray-700 mb-2">
              Room Name
            </label>
            <div className="space-y-2">
              <input
                id="roomName"
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Enter or generate room name"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                required
              />
              <button
                type="button"
                onClick={generateRoomName}
                className="w-full min-h-[44px] px-4 py-2.5 bg-primary-100 text-primary-800 rounded-lg hover:bg-primary-200 transition font-medium text-sm"
              >
                Generate room name
              </button>
            </div>
          </div>

          <div className="flex items-center">
            <input
              id="audioOnly"
              type="checkbox"
              checked={audioOnly}
              onChange={(e) => setAudioOnly(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="audioOnly" className="ml-2 text-sm text-gray-700">
              Audio only mode
            </label>
          </div>

          <button
            type="submit"
            className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 transition shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            Join Meeting
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Share the room name with others to invite them</p>
          {roomName && (
            <div className="mt-4 p-3 bg-primary-50 rounded-lg border border-primary-200">
              <p className="text-xs text-gray-600 mb-2">Or share this invite link:</p>
              <div className="flex items-center gap-2">
                <input
                  id="inviteLinkField"
                  type="text"
                  readOnly
                  value={`${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomName)}`}
                  className="flex-1 px-3 py-2 text-xs bg-white border border-primary-200 rounded text-gray-700"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  type="button"
                  onClick={() => {
                    const inviteLink = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomName)}`
                    // Clipboard can be blocked or unavailable (insecure origin / WebView).
                    const selectForManualCopy = () =>
                      (document.getElementById('inviteLinkField') as HTMLInputElement | null)?.select()
                    try {
                      if (!navigator.clipboard?.writeText) {
                        selectForManualCopy()
                        return
                      }
                      navigator.clipboard.writeText(inviteLink).then(() => {
                        setCopied(true)
                        setTimeout(() => setCopied(false), 2000)
                      }).catch(selectForManualCopy)
                    } catch {
                      selectForManualCopy()
                    }
                  }}
                  className="min-h-[44px] min-w-[64px] px-4 bg-primary-600 text-white text-sm rounded hover:bg-primary-700 transition"
                  title="Copy link"
                  aria-live="polite"
                >
                  {copied ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Tip: "Generate room name" creates a private, hard-to-guess room.
          </p>
        </div>
      </div>

      <InstallPrompt />
    </div>
  )
}

