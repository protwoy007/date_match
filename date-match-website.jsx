import React, { useState } from 'react';

const PRESET_TIMES = [
  { label: 'Evening', time: '19:00' },
  { label: 'Night', time: '20:30' },
  { label: 'Late Night', time: '22:00' }
];

const FOOD_OPTIONS = [
  { emoji: '🍱', name: 'Sushi' },
  { emoji: '🍝', name: 'Pasta' },
  { emoji: '🍕', name: 'Pizza' },
  { emoji: '🍛', name: 'Biryani' },
  { emoji: '🍢', name: 'Kebabs' },
  { emoji: '🌮', name: 'Tacos' },
  { emoji: '🍜', name: 'Ramen' },
  { emoji: '🍔', name: 'Burgers' },
  { emoji: '🍰', name: 'Desserts' },
  { emoji: '🥘', name: 'Haleem' },
  { emoji: '🥟', name: 'Pitha' },
  { emoji: '🍲', name: 'Kichuri' }
];

export default function DateMatchWebsite() {
  const [userRole, setUserRole] = useState(null);
  const [currentView, setCurrentView] = useState('home');
  const [proposals, setProposals] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    selectedFoods: [],
    message: ''
  });

  const [currentStep, setCurrentStep] = useState('date');

  const handleDateSelect = (date) => {
    setFormData({ ...formData, date });
    setCurrentStep('time');
  };

  const handleTimeSelect = (time) => {
    setFormData({ ...formData, time });
    setCurrentStep('food');
  };

  const handleFoodToggle = (food) => {
    setFormData(prev => {
      const isSelected = prev.selectedFoods.some(f => f.name === food.name);
      return {
        ...prev,
        selectedFoods: isSelected 
          ? prev.selectedFoods.filter(f => f.name !== food.name)
          : [...prev.selectedFoods, food]
      };
    });
  };

  const submitProposal = () => {
    if (!formData.date || !formData.time || formData.selectedFoods.length === 0) {
      alert('Please fill all fields');
      return;
    }

    const newProposal = {
      id: Date.now(),
      date: formData.date,
      time: formData.time,
      foods: formData.selectedFoods,
      status: 'pending',
      userResponse: null,
      timestamp: new Date().toLocaleString()
    };

    setProposals([...proposals, newProposal]);
    triggerConfetti();
    
    setTimeout(() => {
      setFormData({ date: '', time: '', selectedFoods: [], message: '' });
      setCurrentStep('date');
      setCurrentView('adminDashboard');
    }, 3000);
  };

  const respondToProposal = (proposalId, response) => {
    setProposals(proposals.map(p =>
      p.id === proposalId
        ? { ...p, userResponse: response, status: response ? 'accepted' : 'declined' }
        : p
    ));
  };

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  };

  const getFormattedDate = (dateStr) => {
    const date = new Date(dateStr);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
  };

  // Home Screen
  if (currentView === 'home') {
    return (
      <div style={styles.container}>
        <div style={styles.homeContent}>
          <div style={styles.logo}>💕</div>
          <h1 style={styles.title}>Date Match</h1>
          <p style={styles.subtitle}>Find your perfect moment</p>
          
          <div style={styles.roleSelection}>
            <button 
              onClick={() => { setUserRole('user'); setCurrentView('userDashboard'); }}
              style={styles.roleButton}
            >
              <span style={styles.roleIcon}>👤</span>
              <span>User</span>
            </button>
            
            <button 
              onClick={() => { setUserRole('admin'); setCurrentView('adminDashboard'); }}
              style={{...styles.roleButton, background: 'linear-gradient(135deg, #7B68EE 0%, #6A5ACD 100%)'}}
            >
              <span style={styles.roleIcon}>⚙️</span>
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // User Dashboard
  if (userRole === 'user' && currentView === 'userDashboard') {
    const pendingProposals = proposals.filter(p => p.status === 'pending');
    const respondedProposals = proposals.filter(p => p.userResponse !== null);

    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.pageTitle}>Proposals for You</h1>
          <button onClick={() => { setUserRole(null); setCurrentView('home'); }} style={styles.backBtn}>← Back</button>
        </div>

        <div style={styles.dashboardContent}>
          {pendingProposals.length === 0 && respondedProposals.length === 0 ? (
            <p style={styles.emptyText}>No proposals yet ✨</p>
          ) : (
            <>
              {pendingProposals.map(p => (
                <div key={p.id} style={{...styles.proposalCard, borderLeft: '4px solid #FFB6D9'}}>
                  <h3 style={styles.proposalQuestion}>Will you go on a date with me?</h3>
                  <div style={styles.proposalDetails}>
                    <p><strong>📅</strong> {getFormattedDate(p.date)}</p>
                    <p><strong>🕐</strong> {p.time}</p>
                    <p><strong>🍽️</strong> {p.foods.map(f => f.name).join(' & ')}</p>
                  </div>
                  <div style={styles.responseButtons}>
                    <button 
                      onClick={() => respondToProposal(p.id, true)}
                      style={styles.yesButton}
                    >
                      Yes 💕
                    </button>
                    <button 
                      onClick={() => respondToProposal(p.id, false)}
                      style={styles.noButton}
                    >
                      No
                    </button>
                  </div>
                </div>
              ))}

              {respondedProposals.map(p => (
                <div key={p.id} style={{...styles.proposalCard, borderLeft: `4px solid ${p.userResponse ? '#00D084' : '#E74C3C'}`}}>
                  <h3 style={styles.proposalQuestion}>Will you go on a date with me?</h3>
                  <div style={styles.proposalDetails}>
                    <p><strong>📅</strong> {getFormattedDate(p.date)}</p>
                    <p><strong>🕐</strong> {p.time}</p>
                    <p><strong>🍽️</strong> {p.foods.map(f => f.name).join(' & ')}</p>
                  </div>
                  <div style={{...styles.statusBadge, background: p.userResponse ? '#00D084' : '#E74C3C'}}>
                    {p.userResponse ? '✅ You said Yes!' : '❌ You said No'}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  // Admin Dashboard
  if (userRole === 'admin' && currentView === 'adminDashboard') {
    const pendingProposals = proposals.filter(p => p.status === 'pending');
    const respondedProposals = proposals.filter(p => p.userResponse !== null);

    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.pageTitle}>Admin Dashboard</h1>
          <button onClick={() => { setUserRole(null); setCurrentView('home'); }} style={styles.backBtn}>← Back</button>
        </div>

        <div style={styles.dashboardContent}>
          <button 
            onClick={() => setCurrentView('createProposal')}
            style={{...styles.mainButton, background: 'linear-gradient(135deg, #7B68EE 0%, #6A5ACD 100%)'}}
          >
            Create New Proposal ✨
          </button>

          {pendingProposals.length > 0 && (
            <div>
              <h2 style={styles.sectionTitle}>Awaiting Response ⏳</h2>
              {pendingProposals.map(p => (
                <div key={p.id} style={{...styles.proposalCard, borderLeft: '4px solid #FFA500'}}>
                  <div style={styles.proposalHeader}>
                    <span>Sent: {p.timestamp}</span>
                  </div>
                  <p><strong>📅</strong> {getFormattedDate(p.date)}</p>
                  <p><strong>🕐</strong> {p.time}</p>
                  <p><strong>🍽️</strong> {p.foods.map(f => f.name).join(' & ')}</p>
                </div>
              ))}
            </div>
          )}

          {respondedProposals.length > 0 && (
            <div>
              <h2 style={styles.sectionTitle}>Responses 📥</h2>
              {respondedProposals.map(p => (
                <div key={p.id} style={{...styles.proposalCard, borderLeft: `4px solid ${p.userResponse ? '#00D084' : '#E74C3C'}`}}>
                  <div style={styles.proposalHeader}>
                    <span style={{background: p.userResponse ? '#00D084' : '#E74C3C', color: 'white', padding: '5px 15px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold'}}>
                      {p.userResponse ? '✅ Yes' : '❌ No'}
                    </span>
                  </div>
                  <p><strong>📅</strong> {getFormattedDate(p.date)}</p>
                  <p><strong>🕐</strong> {p.time}</p>
                  <p><strong>🍽️</strong> {p.foods.map(f => f.name).join(' & ')}</p>
                </div>
              ))}
            </div>
          )}

          {proposals.length === 0 && (
            <p style={styles.emptyText}>No proposals yet...</p>
          )}
        </div>
      </div>
    );
  }

  // Create Proposal - Step 1: Date
  if (currentView === 'createProposal' && currentStep === 'date') {
    return (
      <div style={styles.container}>
        <button 
          onClick={() => { setCurrentView('adminDashboard'); setCurrentStep('date'); }}
          style={styles.backBtn}
        >
          ← Back
        </button>

        <div style={styles.proposalWrapper}>
          <h2 style={styles.stepTitle}>When are you free?</h2>
          <p style={styles.stepSubtitle}>PICK A DATE</p>

          <div style={styles.calendarWrapper}>
            <Calendar onDateSelect={handleDateSelect} />
          </div>
        </div>
      </div>
    );
  }

  // Create Proposal - Step 2: Time
  if (currentView === 'createProposal' && currentStep === 'time') {
    return (
      <div style={styles.container}>
        <button 
          onClick={() => setCurrentStep('date')}
          style={styles.backBtn}
        >
          ← Back
        </button>

        <div style={styles.proposalWrapper}>
          <h2 style={styles.stepTitle}>What time?</h2>
          <p style={styles.stepSubtitle}>CHOOSE YOUR HOUR</p>

          <div style={styles.timeOptions}>
            {PRESET_TIMES.map((t, idx) => (
              <button
                key={idx}
                onClick={() => handleTimeSelect(t.time)}
                style={styles.timeButton}
              >
                <div style={styles.timeLabel}>{t.label}</div>
                <div style={styles.timeValue}>{t.time}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Create Proposal - Step 3: Food
  if (currentView === 'createProposal' && currentStep === 'food') {
    return (
      <div style={styles.container}>
        <button 
          onClick={() => setCurrentStep('time')}
          style={styles.backBtn}
        >
          ← Back
        </button>

        <div style={styles.proposalWrapper}>
          <h2 style={styles.stepTitle}>What are we feeling?</h2>
          <p style={styles.stepSubtitle}>PICK ONE OR MORE</p>

          <div style={styles.foodGrid}>
            {FOOD_OPTIONS.map((food, idx) => (
              <button
                key={idx}
                onClick={() => handleFoodToggle(food)}
                style={{
                  ...styles.foodCard,
                  borderColor: formData.selectedFoods.some(f => f.name === food.name) ? '#FD8BC0' : '#E8C5D8',
                  borderWidth: formData.selectedFoods.some(f => f.name === food.name) ? '3px' : '2px',
                  background: formData.selectedFoods.some(f => f.name === food.name) ? '#FFE4F0' : '#FFF0F5'
                }}
              >
                <div style={styles.foodEmoji}>{food.emoji}</div>
                <div style={styles.foodName}>{food.name}</div>
              </button>
            ))}
          </div>

          <button 
            onClick={() => setCurrentStep('confirmation')}
            style={styles.confirmButton}
          >
            Continue →
          </button>
        </div>
      </div>
    );
  }

  // Create Proposal - Step 4: Confirmation
  if (currentView === 'createProposal' && currentStep === 'confirmation') {
    return (
      <div style={styles.container}>
        {showConfetti && <Confetti />}

        <button 
          onClick={() => setCurrentStep('food')}
          style={styles.backBtn}
        >
          ← Back
        </button>

        <div style={styles.proposalWrapper}>
          {!showConfetti ? (
            <>
              <h2 style={styles.confirmTitle}>It's a date.</h2>
              <p style={styles.confirmSubtitle}>SOMETHING WONDERFUL AWAITS</p>

              <div style={styles.confirmCard}>
                <div style={styles.confirmSection}>
                  <p style={styles.confirmLabel}>WHEN</p>
                  <p style={styles.confirmValue}>{getFormattedDate(formData.date)}</p>
                  <p style={styles.confirmTime}>{formData.time}</p>
                </div>

                <div style={styles.confirmSection}>
                  <p style={styles.confirmLabel}>WHAT WE'RE HAVING</p>
                  <p style={styles.confirmValue}>{formData.selectedFoods.map(f => f.name).join(' & ')}</p>
                </div>
              </div>

              <button 
                onClick={submitProposal}
                style={styles.submitButton}
              >
                Send Proposal ✨
              </button>

              <button 
                onClick={() => { setCurrentStep('date'); setFormData({ date: '', time: '', selectedFoods: [], message: '' }); }}
                style={styles.startOverBtn}
              >
                Start Over
              </button>
            </>
          ) : (
            <div style={styles.successMessage}>
              <h2 style={{fontSize: '2.5rem', marginBottom: '1rem'}}>Proposal Sent! 💕✨</h2>
              <p style={{fontSize: '1.1rem'}}>Waiting for response...</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

function Calendar({ onDateSelect }) {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5, 1));

  const daysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const monthName = new Date(currentDate.getFullYear(), currentDate.getMonth()).toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase();

  const days = [];
  const blanks = firstDayOfMonth(currentDate);
  const daysCount = daysInMonth(currentDate);

  for (let i = 0; i < blanks; i++) {
    days.push(<div key={`blank-${i}`} style={styles.calendarBlank}></div>);
  }

  for (let i = 1; i <= daysCount; i++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), i);
    const dateStr = date.toISOString().split('T')[0];
    days.push(
      <button
        key={i}
        onClick={() => onDateSelect(dateStr)}
        style={styles.calendarDay}
      >
        {i}
      </button>
    );
  }

  return (
    <div style={styles.calendar}>
      <div style={styles.calendarHeader}>
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))} style={styles.navBtn}>‹</button>
        <span style={styles.monthName}>{monthName}</span>
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))} style={styles.navBtn}>›</button>
      </div>
      <div style={styles.calendarWeekdays}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d}>{d}</div>)}
      </div>
      <div style={styles.calendarDays}>
        {days}
      </div>
    </div>
  );
}

function Confetti() {
  return (
    <div style={styles.confettiContainer}>
      {Array.from({length: 30}).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: Math.random() * 100 + '%',
            top: -10,
            width: 10,
            height: 10,
            background: ['#FFB6D9', '#FD8BC0', '#FFD700', '#FF69B4'][Math.floor(Math.random() * 4)],
            borderRadius: '50%',
            animation: `fall ${2 + Math.random() * 1}s linear forwards`,
            opacity: 0.8
          }}
        />
      ))}
      <style>{`@keyframes fall { to { transform: translateY(100vh) rotate(360deg); opacity: 0; } }`}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #FFB6D9 0%, #FD8BC0 50%, #E6A8D7 100%)',
    padding: '20px',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
  },
  homeContent: {
    textAlign: 'center',
    maxWidth: '500px',
    margin: '100px auto 0'
  },
  logo: {
    fontSize: '80px',
    marginBottom: '20px'
  },
  title: {
    fontSize: '48px',
    color: '#8B4789',
    marginBottom: '10px',
    fontWeight: 'bold'
  },
  subtitle: {
    fontSize: '16px',
    color: '#A56B9C',
    marginBottom: '60px'
  },
  roleSelection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  roleButton: {
    padding: '15px 30px',
    borderRadius: '30px',
    border: '2px solid rgba(139, 71, 137, 0.3)',
    fontSize: '16px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    background: 'linear-gradient(135deg, #FFB6D9 0%, #FD8BC0 100%)',
    boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
    transition: 'transform 0.3s'
  },
  roleIcon: {
    fontSize: '24px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px'
  },
  pageTitle: {
    fontSize: '28px',
    color: '#8B4789',
    margin: 0,
    fontWeight: 'bold'
  },
  backBtn: {
    background: 'rgba(255,255,255,0.5)',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 15px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#8B4789'
  },
  dashboardContent: {
    maxWidth: '600px',
    margin: '0 auto'
  },
  mainButton: {
    width: '100%',
    padding: '20px',
    borderRadius: '15px',
    border: 'none',
    fontSize: '16px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer',
    marginBottom: '30px',
    boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
  },
  proposalCard: {
    background: 'white',
    borderRadius: '15px',
    padding: '20px',
    marginBottom: '15px',
    boxShadow: '0 3px 10px rgba(0,0,0,0.1)'
  },
  proposalQuestion: {
    fontSize: '18px',
    color: '#8B4789',
    marginBottom: '15px',
    fontWeight: 'bold'
  },
  proposalDetails: {
    background: 'rgba(253, 139, 192, 0.1)',
    padding: '15px',
    borderRadius: '10px',
    marginBottom: '15px',
    fontSize: '14px'
  },
  proposalHeader: {
    marginBottom: '15px',
    fontSize: '12px',
    color: '#999'
  },
  responseButtons: {
    display: 'flex',
    gap: '10px'
  },
  yesButton: {
    flex: 1,
    padding: '12px',
    background: '#FD8BC0',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer'
  },
  noButton: {
    flex: 1,
    padding: '12px',
    background: '#CCC',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer'
  },
  statusBadge: {
    padding: '10px',
    borderRadius: '8px',
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold'
  },
  emptyText: {
    textAlign: 'center',
    color: '#AAA',
    fontSize: '16px',
    padding: '40px'
  },
  sectionTitle: {
    fontSize: '18px',
    color: '#8B4789',
    marginTop: '30px',
    marginBottom: '15px',
    fontWeight: 'bold'
  },
  proposalWrapper: {
    maxWidth: '600px',
    margin: '40px auto'
  },
  stepTitle: {
    fontSize: '32px',
    color: '#8B4789',
    textAlign: 'center',
    marginBottom: '5px',
    fontWeight: 'bold'
  },
  stepSubtitle: {
    fontSize: '12px',
    color: '#999',
    textAlign: 'center',
    letterSpacing: '2px',
    marginBottom: '40px',
    fontWeight: 'bold'
  },
  timeOptions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  timeButton: {
    background: 'white',
    border: '2px solid #E8C5D8',
    borderRadius: '20px',
    padding: '20px',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: 'bold',
    transition: 'all 0.3s'
  },
  timeLabel: {
    fontSize: '16px',
    color: '#8B4789'
  },
  timeValue: {
    fontSize: '18px',
    color: '#FD8BC0',
    fontWeight: 'bold'
  },
  foodGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
    marginBottom: '20px'
  },
  foodCard: {
    background: '#FFF0F5',
    border: '2px solid #E8C5D8',
    borderRadius: '15px',
    padding: '20px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.3s'
  },
  foodEmoji: {
    fontSize: '32px',
    marginBottom: '8px'
  },
  foodName: {
    fontSize: '12px',
    color: '#8B4789',
    fontWeight: 'bold'
  },
  confirmButton: {
    width: '100%',
    padding: '15px',
    background: '#FD8BC0',
    border: 'none',
    borderRadius: '10px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '16px'
  },
  confirmTitle: {
    fontSize: '36px',
    color: '#8B4789',
    textAlign: 'center',
    marginBottom: '5px',
    fontWeight: 'bold'
  },
  confirmSubtitle: {
    fontSize: '12px',
    color: '#999',
    textAlign: 'center',
    letterSpacing: '2px',
    marginBottom: '30px',
    fontWeight: 'bold'
  },
  confirmCard: {
    background: 'white',
    borderRadius: '15px',
    padding: '30px',
    marginBottom: '20px',
    boxShadow: '0 3px 10px rgba(0,0,0,0.1)'
  },
  confirmSection: {
    marginBottom: '20px',
    textAlign: 'center'
  },
  confirmLabel: {
    fontSize: '11px',
    color: '#999',
    letterSpacing: '2px',
    fontWeight: 'bold',
    marginBottom: '8px'
  },
  confirmValue: {
    fontSize: '18px',
    color: '#8B4789',
    fontWeight: 'bold',
    margin: '0'
  },
  confirmTime: {
    fontSize: '16px',
    color: '#FD8BC0',
    margin: '5px 0 0 0'
  },
  submitButton: {
    width: '100%',
    padding: '15px',
    background: '#8B4789',
    border: 'none',
    borderRadius: '25px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '16px',
    marginBottom: '10px'
  },
  startOverBtn: {
    width: '100%',
    padding: '12px',
    background: 'transparent',
    border: '2px solid #8B4789',
    borderRadius: '25px',
    color: '#8B4789',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px'
  },
  successMessage: {
    textAlign: 'center',
    padding: '60px 20px',
    color: 'white'
  },
  calendar: {
    background: 'white',
    borderRadius: '15px',
    padding: '20px',
    boxShadow: '0 3px 10px rgba(0,0,0,0.1)'
  },
  calendarHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  navBtn: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#8B4789'
  },
  monthName: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#8B4789',
    letterSpacing: '1px'
  },
  calendarWeekdays: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '10px',
    marginBottom: '10px',
    textAlign: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#999'
  },
  calendarDays: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '10px'
  },
  calendarDay: {
    aspectRatio: '1',
    border: 'none',
    borderRadius: '8px',
    background: '#FFF0F5',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#8B4789',
    transition: 'all 0.3s'
  },
  calendarBlank: {
    aspectRatio: '1'
  },
  calendarWrapper: {
    marginBottom: '20px'
  },
  confettiContainer: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  }
};

function AnalogClock({ time }) {
  const [hours, minutes] = time.split(':').map(Number);
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6;

  return (
    <svg width="150" height="150" viewBox="0 0 150 150" style={{filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.1))'}}>
      <circle cx="75" cy="75" r="70" fill="white" stroke="#FFB6D9" strokeWidth="2"/>
      
      {[12, 3, 6, 9].map((num, i) => {
        const angle = (i * 90 - 90) * (Math.PI / 180);
        const x = 75 + 55 * Math.cos(angle);
        const y = 75 + 55 * Math.sin(angle);
        return <text key={num} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="bold" fill="#FD8BC0">{num}</text>;
      })}

      <line x1="75" y1="75" x2="75" y2="30" stroke="#FD8BC0" strokeWidth="3" strokeLinecap="round" style={{transform: `rotate(${hourAngle}deg)`, transformOrigin: '75px 75px'}} />
      <line x1="75" y1="75" x2="75" y2="20" stroke="#FFB6D9" strokeWidth="2" strokeLinecap="round" style={{transform: `rotate(${minuteAngle}deg)`, transformOrigin: '75px 75px'}} />
      <circle cx="75" cy="75" r="5" fill="#FD8BC0"/>
    </svg>
  );
}

function Confetti() {
  return (
    <div style={styles.confettiContainer}>
      {Array.from({length: 30}).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: Math.random() * 100 + '%',
            top: -10,
            width: 10,
            height: 10,
            background: ['#FFB6D9', '#FD8BC0', '#FFD700', '#FF69B4'][Math.floor(Math.random() * 4)],
            borderRadius: '50%',
            animation: `fall ${2 + Math.random() * 1}s linear forwards`,
            opacity: 0.8
          }}
        />
      ))}
      <style>{`
        @keyframes fall {
          to {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #FFF0F5 0%, #FFE4E1 100%)',
    padding: '20px',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
  },
  homeContent: {
    textAlign: 'center',
    maxWidth: '500px',
    margin: '80px auto 0'
  },
  logo: {
    fontSize: '80px',
    marginBottom: '20px',
    animation: 'pulse 2s ease-in-out infinite'
  },
  title: {
    fontSize: '48px',
    color: '#FD8BC0',
    marginBottom: '10px',
    fontWeight: 'bold'
  },
  subtitle: {
    fontSize: '18px',
    color: '#999',
    marginBottom: '60px'
  },
  roleSelection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  roleButton: {
    padding: '20px',
    borderRadius: '15px',
    border: 'none',
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    transition: 'transform 0.3s, box-shadow 0.3s',
    boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
  },
  roleIcon: {
    fontSize: '32px'
  },
  responseNotification: {
    background: '#FFB6D9',
    color: 'white',
    padding: '15px',
    borderRadius: '8px',
    textAlign: 'center',
    marginBottom: '20px',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  responseButtons: {
    display: 'flex',
    gap: '10px',
    marginTop: '15px'
  },
  yesButton: {
    flex: 1,
    padding: '12px',
    background: 'linear-gradient(135deg, #00D084 0%, #00B873 100%)',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'transform 0.2s'
  },
  noButton: {
    flex: 1,
    padding: '12px',
    background: 'linear-gradient(135deg, #E74C3C 0%, #C0392B 100%)',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'transform 0.2s'
  },
  proposalDetails: {
    background: '#FFF8FC',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '15px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px'
  },
  pageTitle: {
    fontSize: '32px',
    color: '#FD8BC0',
    margin: 0
  },
  logoutBtn: {
    padding: '10px 20px',
    background: '#FFB6D9',
    border: 'none',
    borderRadius: '25px',
    cursor: 'pointer',
    fontWeight: 'bold',
    color: '#fff'
  },
  dashboardContent: {
    maxWidth: '800px',
    margin: '0 auto'
  },
  mainButton: {
    width: '100%',
    padding: '25px',
    background: 'linear-gradient(135deg, #FFB6D9 0%, #FD8BC0 100%)',
    border: 'none',
    borderRadius: '15px',
    fontSize: '20px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer',
    marginBottom: '30px',
    boxShadow: '0 8px 20px rgba(253, 139, 192, 0.3)',
    transition: 'transform 0.3s'
  },
  proposalsSection: {
    marginBottom: '30px'
  },
  sectionTitle: {
    fontSize: '20px',
    color: '#FD8BC0',
    marginBottom: '15px',
    fontWeight: 'bold'
  },
  proposalCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '15px',
    marginBottom: '15px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    border: '1px solid #FFE4E1'
  },
  proposalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px',
    fontSize: '12px',
    color: '#999'
  },
  proposalFrom: {
    fontWeight: 'bold'
  },
  proposalTime: {
    fontSize: '11px'
  },
  statusBadge: {
    display: 'inline-block',
    background: '#FFB6D9',
    color: 'white',
    padding: '5px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    marginTop: '10px'
  },
  emptyText: {
    color: '#999',
    fontStyle: 'italic'
  },
  foodManagement: {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  foodList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '15px'
  },
  foodItem: {
    background: '#FFF0F5',
    border: '1px solid #FFB6D9',
    borderRadius: '20px',
    padding: '8px 15px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '14px'
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '18px',
    color: '#FD8BC0'
  },
  addFoodForm: {
    display: 'flex',
    gap: '10px'
  },
  input: {
    flex: 1,
    padding: '10px 15px',
    border: '1px solid #FFB6D9',
    borderRadius: '8px',
    fontSize: '14px'
  },
  addBtn: {
    padding: '10px 20px',
    background: '#FFB6D9',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    color: 'white'
  },
  proposalWrapper: {
    maxWidth: '600px',
    margin: '20px auto'
  },
  backBtn: {
    background: 'none',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    color: '#FD8BC0',
    marginBottom: '20px',
    fontWeight: 'bold'
  },
  proposalTitle: {
    fontSize: '28px',
    color: '#FD8BC0',
    marginBottom: '25px',
    textAlign: 'center'
  },
  formSection: {
    marginBottom: '25px'
  },
  label: {
    display: 'block',
    marginBottom: '10px',
    fontWeight: 'bold',
    color: '#333'
  },
  timeSection: {
    marginBottom: '25px'
  },
  timeRow: {
    display: 'flex',
    gap: '20px',
    alignItems: 'center'
  },
  timeInput: {
    flex: 1
  },
  timeDisplay: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#FD8BC0',
    marginTop: '10px',
    textAlign: 'center'
  },
  analogClock: {
    display: 'flex',
    justifyContent: 'center'
  },
  foodGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: '10px'
  },
  foodButton: {
    padding: '12px 15px',
    borderRadius: '8px',
    border: '2px solid #FFB6D9',
    background: '#FFF0F5',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'all 0.3s',
    fontSize: '14px'
  },
  textarea: {
    width: '100%',
    padding: '12px',
    border: '1px solid #FFB6D9',
    borderRadius: '8px',
    fontSize: '14px',
    minHeight: '100px',
    fontFamily: 'inherit',
    boxSizing: 'border-box'
  },
  confirmButton: {
    width: '100%',
    padding: '18px',
    background: 'linear-gradient(135deg, #FFB6D9 0%, #FD8BC0 100%)',
    border: 'none',
    borderRadius: '12px',
    fontSize: '18px',
    fontWeight: 'bold',
    color: 'white',
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(253, 139, 192, 0.3)',
    transition: 'transform 0.3s'
  },
  confettiContainer: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  },
  confettiMessage: {
    textAlign: 'center',
    padding: '60px 20px'
  }
};
