import { Shield } from 'lucide-react'
import { useWallet } from '@txnlab/use-wallet-react'
import React, { useState } from 'react'
import ConnectWallet from './components/ConnectWallet'
import ResearchChat from './components/ResearchChat'

interface HomeProps {}

const Home: React.FC<HomeProps> = () => {
  const [openWalletModal, setOpenWalletModal] = useState<boolean>(false)
  const { activeAddress } = useWallet()

  const toggleWalletModal = () => {
    setOpenWalletModal(!openWalletModal)
  }

  return (
    <div className="min-h-screen bg-base-200 flex flex-col">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-4 lg:px-8">
        <div className="flex-1 gap-2">
          <Shield className="text-primary" size={28} />
          <div>
            <h1 className="text-xl font-bold">CreatorGuard</h1>
            <p className="text-xs text-base-content/50">Research tools with quality insurance</p>
          </div>
        </div>
        <div className="flex-none flex items-center gap-2">
          <span className="badge badge-outline badge-sm hidden sm:inline-flex">TestNet</span>
          <button className="btn btn-primary btn-sm" onClick={toggleWalletModal}>
            {activeAddress
              ? `${activeAddress.slice(0, 6)}...${activeAddress.slice(-4)}`
              : 'Connect Pera Wallet'}
          </button>
        </div>
      </header>

      {/* Main chat area */}
      <main className="flex-1 flex flex-col max-w-3xl w-full mx-auto">
        <ResearchChat onConnectWallet={toggleWalletModal} />
      </main>

      <ConnectWallet openModal={openWalletModal} closeModal={toggleWalletModal} />
    </div>
  )
}

export default Home
