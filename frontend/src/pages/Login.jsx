import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  // isRegister toggles between the Login form and the Register form.
  // step drives which screen is showing:
  //   'credentials'   — normal login/register form
  //   'otp'           — OTP verification after login/register
  //   'forgot-email'  — ask for the email to send a reset OTP to
  //   'forgot-reset'  — enter that OTP plus a new password
  const [isRegister, setIsRegister] = useState(false);
  const [step, setStep] = useState('credentials');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    requestLoginOtp,
    requestRegisterOtp,
    verifyOtp,
    resendOtp,
    requestPasswordResetOtp,
    resetPassword,
  } = useAuth();
  const navigate = useNavigate();

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      // Both signup and login now stop here and wait for OTP — the only
      // difference is which endpoint issues that OTP.
      if (isRegister) {
        await requestRegisterOtp(name, email, password);
      } else {
        await requestLoginOtp(email, password);
      }
      setStep('otp');
      setInfo(`A 6-digit code was sent to ${email}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyOtp(email, otp);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Incorrect or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      await resendOtp(email);
      setInfo('A new code has been sent to your email');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP');
    }
  };

  const handleForgotEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await requestPasswordResetOtp(email);
      setStep('forgot-reset');
      setInfo(`A 6-digit code was sent to ${email}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotResend = async () => {
    setError('');
    setInfo('');
    try {
      await requestPasswordResetOtp(email);
      setInfo('A new code has been sent to your email');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP');
    }
  };

  const backToCredentials = () => {
    setStep('credentials');
    setOtp('');
    setNewPassword('');
    setError('');
    setInfo('');
  };

  const goToForgotPassword = () => {
    setStep('forgot-email');
    setError('');
    setInfo('');
  };

  const submitHandlers = {
    credentials: handleCredentialsSubmit,
    otp: handleOtpSubmit,
    'forgot-email': handleForgotEmailSubmit,
    'forgot-reset': handleResetSubmit,
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submitHandlers[step]}>
        {step === 'credentials' && (
          <>
            <h1>{isRegister ? 'Create Account' : 'Welcome Back'}</h1>
            <p className="auth-subtitle">
              {isRegister ? 'Sign up to access the portal' : 'Login to your Business Portal'}
            </p>

            {error && <div className="auth-error">{error}</div>}

            {isRegister && (
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {!isRegister && (
              <p className="auth-toggle" style={{ textAlign: 'right', marginTop: -6 }}>
                <span onClick={goToForgotPassword}>Forgot password?</span>
              </p>
            )}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Please wait...' : isRegister ? 'Sign Up' : 'Continue'}
            </button>

            <p className="auth-toggle">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <span
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError('');
                }}
              >
                {isRegister ? 'Login' : 'Sign Up'}
              </span>
            </p>
          </>
        )}

        {step === 'otp' && (
          <>
            <h1>Enter Verification Code</h1>
            <p className="auth-subtitle">{info}</p>

            {error && <div className="auth-error">{error}</div>}

            <div className="form-group">
              <label>6-Digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                autoFocus
                style={{ letterSpacing: '6px', fontSize: '20px', textAlign: 'center' }}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading || otp.length !== 6}>
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>

            <p className="auth-toggle">
              Didn't get the code? <span onClick={handleResend}>Resend OTP</span>
            </p>
            <p className="auth-toggle">
              <span onClick={backToCredentials}>← Back to login</span>
            </p>
          </>
        )}

        {step === 'forgot-email' && (
          <>
            <h1>Reset Password</h1>
            <p className="auth-subtitle">
              Enter your account email and we'll send you a code to reset your password.
            </p>

            {error && <div className="auth-error">{error}</div>}

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Please wait...' : 'Send Reset Code'}
            </button>

            <p className="auth-toggle">
              <span onClick={backToCredentials}>← Back to login</span>
            </p>
          </>
        )}

        {step === 'forgot-reset' && (
          <>
            <h1>Set New Password</h1>
            <p className="auth-subtitle">{info}</p>

            {error && <div className="auth-error">{error}</div>}

            <div className="form-group">
              <label>6-Digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                autoFocus
                style={{ letterSpacing: '6px', fontSize: '20px', textAlign: 'center' }}
              />
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading || otp.length !== 6}
            >
              {loading ? 'Resetting...' : 'Reset Password & Login'}
            </button>

            <p className="auth-toggle">
              Didn't get the code? <span onClick={handleForgotResend}>Resend OTP</span>
            </p>
            <p className="auth-toggle">
              <span onClick={backToCredentials}>← Back to login</span>
            </p>
          </>
        )}
      </form>
    </div>
  );
};

export default Login;
