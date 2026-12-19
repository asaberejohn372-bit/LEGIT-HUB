
import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, Pressable,
  StyleSheet, Alert, ActivityIndicator, Linking
} from 'react-native';
import * as Clipboard from 'expo-clipboard';

const SUPABASE_URL = 'https://cypnymcegnoymqihesng.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KgxSgeeEyxxkjHUq30jjig_lvhS4I5V';

const CREATE_TICKET_URL = `${SUPABASE_URL}/functions/v1/quick-function`;
const CUSTOMER_TICKETS_URL = `${SUPABASE_URL}/functions/v1/dynamic-processor`;
const PAYSTACK_INITIALIZE_URL = `${SUPABASE_URL}/functions/v1/hyper-handler`;
const PAYSTACK_VERIFY_URL = `${SUPABASE_URL}/functions/v1/rapid-processor`;
const CUSTOMER_ACCESS_URL = `${SUPABASE_URL}/functions/v1/super-worker`;
const UNLOCK_COUNTS_URL = `${SUPABASE_URL}/functions/v1/ticket-unlock-counts`;

// Keep the final hyphen: this is the working function name.
const CLEAR_COMPLETED_URL = `${SUPABASE_URL}/functions/v1/clear-completed-tickets-function-`;

export default function App() {
  const [page, setPage] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');

  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');
  const [username, setUsername] = useState('');
  const [customerUsername, setCustomerUsername] = useState('');
  const [customerToken, setCustomerToken] = useState('');

  const [tickets, setTickets] = useState([]);
  const [customerTickets, setCustomerTickets] = useState([]);
  const [adminSelections, setAdminSelections] = useState([]);
  const [pendingPayments, setPendingPayments] = useState({});
  const [unlockedTickets, setUnlockedTickets] = useState({});
  const [unlockCounts, setUnlockCounts] = useState({});

  const [title, setTitle] = useState('');
  const [selections, setSelections] = useState(5);
  const [odds, setOdds] = useState('');
  const [price, setPrice] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [description, setDescription] = useState('');
  const [selectionDetails, setSelectionDetails] = useState('');

  const headers = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
  };

  async function readResponse(response) {
    const responseText = await response.text();
    let data = {};

    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }

    if (!response.ok) {
      throw new Error(
        data.message || data.error ||
        `HTTP ${response.status}: ${responseText}`
      );
    }

    return data;
  }

  async function loadUnlockCounts() {
    try {
      const response = await fetch(UNLOCK_COUNTS_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({}),
      });

      const data = await readResponse(response);

      if (data.success && data.counts) {
        setUnlockCounts(data.counts);
      }
    } catch (error) {
      console.log('Unlock count error:', error.message);
    }
  }

  async function customerSignUp() {
    if (!customerEmail.trim() || !customerPassword || !username.trim()) {
      Alert.alert(
        'Missing details',
        'Enter your username, email and password.'
      );
      return;
    }

    if (customerPassword.length < 6) {
      Alert.alert('Password too short', 'Use at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${SUPABASE_URL}/auth/v1/signup`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            email: customerEmail.trim().toLowerCase(),
            password: customerPassword,
            data: { username: username.trim() },
          }),
        }
      );

      const data = await readResponse(response);

      if (data.session?.access_token) {
        setCustomerToken(data.session.access_token);
        setCustomerUsername(
          data.user?.user_metadata?.username || username.trim()
        );
        setCustomerEmail(data.user?.email || customerEmail);
        setPage('customer');
        await loadCustomerTickets();
        Alert.alert('Welcome', 'Your account has been created.');
      } else {
        Alert.alert(
          'Check your email',
          'Your account was created. If email confirmation is enabled, confirm your email and then log in.'
        );
        setPage('customer-login');
      }
    } catch (error) {
      Alert.alert('Sign-up error', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function customerLogin() {
    if (!customerEmail.trim() || !customerPassword) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            email: customerEmail.trim().toLowerCase(),
            password: customerPassword,
          }),
        }
      );

      const data = await readResponse(response);

      if (!data.access_token) {
        throw new Error('Login failed. Please try again.');
      }

      setCustomerToken(data.access_token);
      setCustomerUsername(
        data.user?.user_metadata?.username ||
        data.user?.email?.split('@')[0] ||
        'Customer'
      );
      setCustomerEmail(data.user?.email || customerEmail);

      setPage('customer');
      await loadCustomerTickets();

      Alert.alert('Welcome back', 'You are logged in.');
    } catch (error) {
      Alert.alert('Customer login error', error.message);
    } finally {
      setLoading(false);
    }
  }

  function customerLogout() {
    setCustomerToken('');
    setCustomerUsername('');
    setCustomerPassword('');
    setPendingPayments({});
    setUnlockedTickets({});
    setMenuOpen(false);
    setPage('home');
  }

  async function loadTickets(accessToken) {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/public_tickets?select=*&order=created_at.desc`,
      {
        headers: {
          ...headers,
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const data = await readResponse(response);
    setTickets(data);

    const selectionResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/ticket_selections?select=id,ticket_id,match_name,status,sort_order&order=sort_order.asc`,
      {
        headers: {
          ...headers,
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const selectionData = await readResponse(selectionResponse);
    setAdminSelections(selectionData);
  }

  async function loadCustomerTickets() {
    setLoading(true);

    try {
      const response = await fetch(CUSTOMER_TICKETS_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({ name: 'Functions' }),
      });

      const data = await readResponse(response);

      if (!data.success || !Array.isArray(data.tickets)) {
        throw new Error(data.message || 'Could not load tickets.');
      }

      setCustomerTickets(data.tickets);
      await loadUnlockCounts();
      setPage('customer');
    } catch (error) {
      Alert.alert('Customer tickets error', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function startPayment(ticket) {
    const paymentEmail = customerEmail.trim().toLowerCase();

    if (!customerToken) {
      Alert.alert(
        'Login required',
        'Please log in or create an account before purchasing a ticket.'
      );
      setPage('customer-login');
      return;
    }

    if (
      !paymentEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paymentEmail)
    ) {
      Alert.alert('Email required', 'Enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(PAYSTACK_INITIALIZE_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          ticket_id: ticket.id,
          email: paymentEmail,
        }),
      });

      const data = await readResponse(response);

      if (!data.success || !data.authorization_url || !data.reference) {
        throw new Error(data.message || 'Could not start payment.');
      }

      setPendingPayments(previous => ({
        ...previous,
        [String(ticket.id)]: {
          reference: data.reference,
          email: paymentEmail,
        },
      }));

      await Linking.openURL(data.authorization_url);

      Alert.alert(
        'Payment started',
        'Complete your payment in Paystack. Return here and tap VERIFY & UNLOCK.'
      );
    } catch (error) {
      Alert.alert('Payment error', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyAndUnlock(ticket) {
    const ticketKey = String(ticket.id);
    const pending = pendingPayments[ticketKey];

    if (!pending?.reference || !pending?.email) {
      Alert.alert('No payment reference', 'Tap PAY & UNLOCK first.');
      return;
    }

    setLoading(true);

    try {
      const verifyResponse = await fetch(PAYSTACK_VERIFY_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          reference: pending.reference,
        }),
      });

      const verifyData = await readResponse(verifyResponse);

      if (!verifyData.success || verifyData.paid !== true) {
        throw new Error(
          verifyData.message || 'Payment has not been confirmed.'
        );
      }

      const accessResponse = await fetch(CUSTOMER_ACCESS_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          reference: pending.reference,
          email: pending.email,
        }),
      });

      const accessData = await readResponse(accessResponse);

      if (!accessData.success || !accessData.paid || !accessData.ticket) {
        throw new Error(
          accessData.message ||
          'Payment verified, but ticket access could not be loaded.'
        );
      }

      setUnlockedTickets(previous => ({
        ...previous,
        [ticketKey]: accessData.ticket,
      }));

      await loadUnlockCounts();

      Alert.alert(
        'Payment successful',
        'Your predictions and booking code are now unlocked.'
      );
    } catch (error) {
      Alert.alert('Verification error', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    if (!email.trim() || !password) {
      Alert.alert('Missing details', 'Enter your admin email and password.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await readResponse(response);

      if (!data.access_token) {
        throw new Error('Login response did not contain an access token.');
      }

      setToken(data.access_token);
      await loadTickets(data.access_token);
      setPage('admin');

      Alert.alert('Success', 'Admin login successful.');
    } catch (error) {
      Alert.alert('Login error', error.message);
    } finally {
      setLoading(false);
    }
  }

  function parseSelections() {
    const lines = selectionDetails
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);

    if (lines.length !== selections) {
      throw new Error(
        `You selected ${selections} matches, but entered ${lines.length}.`
      );
    }

    return lines.map((line, index) => {
      const parts = line.split('|').map(part => part.trim());

      if (parts.length !== 4 || parts.some(part => !part)) {
        throw new Error(
          `Line ${index + 1}: use Match | Market | Prediction | Odds`
        );
      }

      const selectionOdds = Number(parts[3]);

      if (!Number.isFinite(selectionOdds) || selectionOdds <= 0) {
        throw new Error(`Line ${index + 1} has invalid odds.`);
      }

      return {
        match_name: parts[0],
        market: parts[1],
        prediction: parts[2],
        selection_odds: selectionOdds,
        sort_order: index + 1,
        status: 'Pending',
      };
    });
  }

  async function createTicket() {
    if (
      !Number.isInteger(Number(selections)) ||
      Number(selections) < 5 ||
      Number(selections) > 45
    ) {
      Alert.alert(
        'Invalid selections',
        'Choose a number between 5 and 45.'
      );
      return;
    }

    if (!title.trim() || !odds.trim() || !bookingCode.trim() || !price.trim()) {
      Alert.alert(
        'Missing details',
        'Enter title, combined odds, selling price and booking code.'
      );
      return;
    }

    let parsedSelections;

    try {
      parsedSelections = parseSelections();
    } catch (error) {
      Alert.alert('Check selections', error.message);
      return;
    }

    const totalOdds = Number(odds);
    const sellingPrice = Number(price);

    if (!Number.isFinite(totalOdds) || totalOdds <= 0) {
      Alert.alert('Invalid odds', 'Enter valid combined odds.');
      return;
    }

    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      Alert.alert('Invalid price', 'Enter a valid selling price.');
      return;
    }

    setLoading(true);
    let ticketCreated = false;

    try {
      const createResponse = await fetch(CREATE_TICKET_URL, {
        method: 'POST',
        headers: {
          ...headers,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          selections,
          total_odds: totalOdds,
          price: sellingPrice,
          booking_code: bookingCode.trim(),
          description,
          ticket_type: `${selections} Odds`,
        }),
      });

      await readResponse(createResponse);
      ticketCreated = true;

      const findUrl =
        `${SUPABASE_URL}/rest/v1/public_tickets` +
        `?select=id,title,created_at` +
        `&title=eq.${encodeURIComponent(title.trim())}` +
        `&order=created_at.desc&limit=1`;

      const findResponse = await fetch(findUrl, {
        headers: {
          ...headers,
          Authorization: `Bearer ${token}`,
        },
      });

      const foundTickets = await readResponse(findResponse);

      if (!Array.isArray(foundTickets) || foundTickets.length === 0) {
        throw new Error('Ticket created, but its ID could not be found.');
      }

      const ticketId = foundTickets[0].id;

      const rows = parsedSelections.map(item => ({
        ticket_id: ticketId,
        match_name: item.match_name,
        market: item.market,
        prediction: item.prediction,
        selection_odds: item.selection_odds,
        sort_order: item.sort_order,
        status: 'Pending',
      }));

      const saveResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/ticket_selections`,
        {
          method: 'POST',
          headers: {
            ...headers,
            Authorization: `Bearer ${token}`,
            Prefer: 'return=representation',
          },
          body: JSON.stringify(rows),
        }
      );

      await readResponse(saveResponse);

      Alert.alert(
        'Success',
        'Ticket and selections saved. The ticket is awaiting approval.'
      );

      setTitle('');
      setSelections(5);
      setOdds('');
      setPrice('');
      setBookingCode('');
      setDescription('');
      setSelectionDetails('');

      await loadTickets(token);
    } catch (error) {
      Alert.alert(
        ticketCreated ? 'Ticket created, check selections' : 'Ticket error',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateTicket(ticket, changes, actionName) {
    setLoading(true);

    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/public_tickets?id=eq.${ticket.id}`,
        {
          method: 'PATCH',
          headers: {
            ...headers,
            Authorization: `Bearer ${token}`,
            Prefer: 'return=representation',
          },
          body: JSON.stringify(changes),
        }
      );

      const updated = await readResponse(response);

      if (!updated || updated.length === 0) {
        throw new Error('No ticket was updated. Check admin permissions.');
      }

      await loadTickets(token);
      Alert.alert('Success', actionName);
    } catch (error) {
      Alert.alert('Update error', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateMatchStatus(selection, newStatus) {
    setLoading(true);

    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/ticket_selections?id=eq.${selection.id}`,
        {
          method: 'PATCH',
          headers: {
            ...headers,
            Authorization: `Bearer ${token}`,
            Prefer: 'return=representation',
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const updated = await readResponse(response);

      if (!updated || updated.length === 0) {
        throw new Error('Match status was not updated.');
      }

      await loadTickets(token);
      Alert.alert('Updated', `${selection.match_name}: ${newStatus}`);
    } catch (error) {
      Alert.alert('Status update error', error.message);
    } finally {
      setLoading(false);
    }
  }

  // PERMANENTLY DELETE ANY TICKET
  async function clearCompletedTicket(ticket) {
    if (!token) {
      Alert.alert('Admin login required', 'Please log in again.');
      return;
    }

    Alert.alert(
      'PERMANENTLY DELETE TICKET?',
      `This will permanently delete "${ticket.title}", its matches and related payment records. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'DELETE PERMANENTLY',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);

            try {
              const response = await fetch(CLEAR_COMPLETED_URL, {
                method: 'POST',
                headers: {
                  ...headers,
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  ticket_id: String(ticket.id),
                }),
              });

              const data = await readResponse(response);

              if (!data.success) {
                throw new Error(
                  data.message || 'Could not delete ticket.'
                );
              }

              await loadTickets(token);

              Alert.alert(
                'Ticket deleted',
                'The ticket and its related records have been permanently deleted.'
              );
            } catch (error) {
              Alert.alert('Deletion error', error.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }

  async function copyBookingCode(code) {
    if (!code || code === 'Booking code unavailable') {
      Alert.alert('Unavailable', 'There is no booking code to copy.');
      return;
    }

    try {
      await Clipboard.setStringAsync(String(code));
      Alert.alert('Copied', 'Booking code copied. You can paste it into SportyBet.');
    } catch {
      Alert.alert('Copy failed', 'Please select and copy the booking code manually.');
    }
  }

  function renderUnlockedTicket(ticket) {
    const unlocked = unlockedTickets[String(ticket.id)];

    if (!unlocked) return null;

    const unlockedSelections = Array.isArray(unlocked.predictions)
      ? unlocked.predictions
      : Array.isArray(unlocked.ticket_selections)
        ? unlocked.ticket_selections
        : [];

    const code =
      unlocked.booking_code ||
      unlocked.ticket?.booking_code ||
      'Booking code unavailable';

    return (
      <View style={styles.unlockedBox}>
        <Text style={styles.unlockedHeading}>TICKET UNLOCKED</Text>

        <Text style={styles.ticketInfo}>SportyBet booking code:</Text>
        <Text selectable style={styles.bookingCode}>{code}</Text>

        <Pressable
          style={styles.copyButton}
          onPress={() => copyBookingCode(code)}
        >
          <Text style={styles.buttonText}>COPY BOOKING CODE</Text>
        </Pressable>

        <Text style={styles.unlockedHeading}>YOUR PREDICTIONS</Text>

        {unlockedSelections.length === 0 ? (
          <Text style={styles.ticketInfo}>
            No selections were returned. Please contact the administrator.
          </Text>
        ) : (
          unlockedSelections.map((item, index) => (
            <View key={String(item.id || index)} style={styles.selectionRow}>
              <Text style={styles.selectionNumber}>
                {index + 1}. {item.match_name}
              </Text>
              <Text style={styles.ticketInfo}>Market: {item.market}</Text>
              <Text style={styles.prediction}>
                Prediction: {item.prediction}
              </Text>
              <Text style={styles.ticketInfo}>
                Odds: {item.selection_odds}
              </Text>
            </View>
          ))
        )}
      </View>
    );
  }

  function statusColor(status) {
    const normalized = String(status || 'Pending').toLowerCase();

    if (normalized === 'won') return '#24d17c';
    if (normalized === 'lost') return '#ff5555';
    if (normalized === 'live') return '#ffc247';

    return '#70c4ff';
  }

  function renderMenu() {
    if (!menuOpen) return null;

    return (
      <View style={styles.menu}>
        {customerToken ? (
          <>
            <Text style={styles.menuUsername}>
              {customerUsername || 'Customer'}
            </Text>
            <Text style={styles.menuEmail}>{customerEmail}</Text>

            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuOpen(false);
                loadCustomerTickets();
              }}
            >
              <Text style={styles.menuText}>AVAILABLE TICKETS</Text>
            </Pressable>

            <Pressable style={styles.menuItem} onPress={customerLogout}>
              <Text style={styles.menuText}>LOG OUT</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuOpen(false);
                setPage('customer-login');
              }}
            >
              <Text style={styles.menuText}>CUSTOMER LOGIN</Text>
            </Pressable>

            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuOpen(false);
                setPage('signup');
              }}
            >
              <Text style={styles.menuText}>SIGN UP</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <Text style={styles.logo}>LEGIT ODDS</Text>
          <Text style={styles.subtitle}>PREDICT</Text>
        </View>

        <Pressable
          style={styles.menuButton}
          onPress={() => setMenuOpen(!menuOpen)}
        >
          <Text style={styles.menuButtonText}>
            {menuOpen ? 'CLOSE ✕' : 'MENU ☰'}
          </Text>
        </Pressable>
      </View>

      {renderMenu()}

      {page === 'home' && (
        <View style={styles.card}>
          <Text style={styles.heading}>WELCOME</Text>
          <Text style={styles.info}>
            Predict Smart. Play Responsibly.
          </Text>

          <Pressable
            style={styles.button}
            onPress={loadCustomerTickets}
            disabled={loading}
          >
            <Text style={styles.buttonText}>AVAILABLE TICKETS</Text>
          </Pressable>

          {!customerToken && (
            <>
              <Pressable
                style={styles.adminHomeButton}
                onPress={() => setPage('signup')}
              >
                <Text style={styles.buttonText}>CREATE CUSTOMER ACCOUNT</Text>
              </Pressable>

              <Pressable
                style={styles.refreshButton}
                onPress={() => setPage('customer-login')}
              >
                <Text style={styles.buttonText}>CUSTOMER LOGIN</Text>
              </Pressable>
            </>
          )}

          <Pressable
            style={styles.adminHomeButton}
            onPress={() => setPage('login')}
          >
            <Text style={styles.buttonText}>ADMIN</Text>
          </Pressable>
        </View>
      )}

      {page === 'signup' && (
        <View style={styles.card}>
          <Text style={styles.heading}>CREATE ACCOUNT</Text>

          <Text style={styles.label}>Choose username</Text>
          <TextInput
            style={styles.input}
            placeholder="Your username"
            placeholderTextColor="#8995aa"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={styles.input}
            placeholder="Your email"
            placeholderTextColor="#8995aa"
            value={customerEmail}
            onChangeText={setCustomerEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="At least 6 characters"
            placeholderTextColor="#8995aa"
            secureTextEntry
            value={customerPassword}
            onChangeText={setCustomerPassword}
          />

          <Pressable
            style={styles.button}
            onPress={customerSignUp}
            disabled={loading}
          >
            <Text style={styles.buttonText}>SIGN UP</Text>
          </Pressable>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('customer-login')}
          >
            <Text style={styles.backText}>ALREADY HAVE AN ACCOUNT? LOGIN</Text>
          </Pressable>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('home')}
          >
            <Text style={styles.backText}>BACK HOME</Text>
          </Pressable>
        </View>
      )}

      {page === 'customer-login' && (
        <View style={styles.card}>
          <Text style={styles.heading}>CUSTOMER LOGIN</Text>

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#8995aa"
            autoCapitalize="none"
            keyboardType="email-address"
            value={customerEmail}
            onChangeText={setCustomerEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#8995aa"
            secureTextEntry
            value={customerPassword}
            onChangeText={setCustomerPassword}
          />

          <Pressable
            style={styles.button}
            onPress={customerLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>LOGIN</Text>
          </Pressable>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('signup')}
          >
            <Text style={styles.backText}>CREATE NEW ACCOUNT</Text>
          </Pressable>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('home')}
          >
            <Text style={styles.backText}>BACK HOME</Text>
          </Pressable>
        </View>
      )}

      {page === 'login' && (
        <View style={styles.card}>
          <Text style={styles.heading}>ADMIN LOGIN</Text>

          <TextInput
            style={styles.input}
            placeholder="Admin email"
            placeholderTextColor="#8995aa"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#8995aa"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Pressable
            style={styles.button}
            onPress={login}
            disabled={loading}
          >
            <Text style={styles.buttonText}>ADMIN LOGIN</Text>
          </Pressable>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('home')}
          >
            <Text style={styles.backText}>BACK HOME</Text>
          </Pressable>
        </View>
      )}

      {page === 'customer' && (
        <>
          <View style={styles.card}>
            <Text style={styles.heading}>AVAILABLE TICKETS</Text>

            {customerToken ? (
              <Text style={styles.info}>
                Welcome, {customerUsername}!
              </Text>
            ) : (
              <Text style={styles.info}>
                Log in or create an account to purchase tickets.
              </Text>
            )}

            <Pressable
              style={styles.refreshButton}
              onPress={loadCustomerTickets}
              disabled={loading}
            >
              <Text style={styles.buttonText}>REFRESH TICKETS</Text>
            </Pressable>

            {customerTickets.length === 0 ? (
              <Text style={styles.empty}>
                No published tickets available yet.
              </Text>
            ) : (
              customerTickets.map(ticket => {
                const ticketKey = String(ticket.id);
                const pending = pendingPayments[ticketKey];
                const unlocked = unlockedTickets[ticketKey];

                return (
                  <View key={ticketKey} style={styles.ticket}>
                    <Text style={styles.ticketTitle}>{ticket.title}</Text>

                    <Text style={styles.ticketInfo}>
                      Selections: {ticket.selections}
                    </Text>

                    <Text style={styles.label}>MATCHES</Text>

                    {Array.isArray(ticket.match_names) &&
                    ticket.match_names.length > 0 ? (
                      ticket.match_names.map((item, index) => {
                        const matchName =
                          typeof item === 'string'
                            ? item
                            : item.match_name;

                        const matchStatus =
                          typeof item === 'string'
                            ? 'Pending'
                            : item.status || 'Pending';

                        return (
                          <View
                            key={`${ticket.id}-${index}`}
                            style={styles.matchRow}
                          >
                            <View style={styles.matchTopRow}>
                              <Text style={styles.matchName}>
                                {index + 1}. {matchName}
                              </Text>

                              <Text
                                style={[
                                  styles.matchStatus,
                                  { color: statusColor(matchStatus) },
                                ]}
                              >
                                {String(matchStatus).toUpperCase()}
                              </Text>
                            </View>

                            {!unlocked && (
                              <Text style={styles.lockedPrediction}>
                                🔒 Prediction Locked
                              </Text>
                            )}
                          </View>
                        );
                      })
                    ) : (
                      <Text style={styles.ticketInfo}>
                        Match names are not available yet.
                      </Text>
                    )}

                    <Text style={styles.ticketInfo}>
                      Combined odds: {ticket.total_odds}
                    </Text>

                    <Text style={styles.customerPrice}>
                      GH₵{ticket.price}
                    </Text>

                    <Text style={styles.ticketInfo}>
                      🔓 Unlocked by {unlockCounts[String(ticket.id)] || 0} customers
                    </Text>

                    {unlocked ? (
                      renderUnlockedTicket(ticket)
                    ) : (
                      <>
                        <Text style={styles.locked}>
                          PAY TO UNLOCK PREDICTIONS AND BOOKING CODE
                        </Text>

                        {!pending ? (
                          <Pressable
                            style={styles.payButton}
                            onPress={() => startPayment(ticket)}
                            disabled={loading}
                          >
                            <Text style={styles.buttonText}>
                              PAY & UNLOCK
                            </Text>
                          </Pressable>
                        ) : (
                          <>
                            <Text style={styles.ticketInfo}>
                              Payment reference:
                            </Text>
                            <Text style={styles.reference}>
                              {pending.reference}
                            </Text>

                            <Text style={styles.hint}>
                              Complete payment in Paystack, return here, then verify.
                            </Text>

                            <Pressable
                              style={styles.verifyButton}
                              onPress={() => verifyAndUnlock(ticket)}
                              disabled={loading}
                            >
                              <Text style={styles.buttonText}>
                                VERIFY & UNLOCK
                              </Text>
                            </Pressable>
                          </>
                        )}
                      </>
                    )}
                  </View>
                );
              })
            )}
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('home')}
          >
            <Text style={styles.backText}>BACK HOME</Text>
          </Pressable>
        </>
      )}

      {page === 'admin' && token && (
        <>
          <View style={styles.card}>
            <Text style={styles.heading}>CREATE NEW TICKET</Text>

            <Text style={styles.label}>Ticket title</Text>
            <TextInput
              style={styles.input}
              placeholder="Today's Strong Picks"
              placeholderTextColor="#8995aa"
              value={title}
              onChangeText={setTitle}
            />

            {/* ADMIN CHOOSES ANY NUMBER FROM 5 TO 45 */}
            <Text style={styles.label}>
              Choose number of selections (5–45)
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter number from 5 to 45"
              placeholderTextColor="#8995aa"
              keyboardType="number-pad"
              value={String(selections)}
              onChangeText={value => {
                const cleaned = value.replace(/[^0-9]/g, '');
                setSelections(cleaned === '' ? 0 : Number(cleaned));
              }}
            />

            <Text style={styles.label}>
              Enter your {selections} match selections
            </Text>

            <Text style={styles.hint}>
              One match per line. Separate details with | symbols.
            </Text>

            <TextInput
              style={[styles.input, styles.selectionInput]}
              placeholder={
                'Arsenal vs Chelsea | Goals | Over 1.5 | 1.25\n' +
                'Barcelona vs Real Madrid | Both Teams To Score | Yes | 1.40'
              }
              placeholderTextColor="#8995aa"
              multiline
              value={selectionDetails}
              onChangeText={setSelectionDetails}
            />

            <Text style={styles.hint}>
              Format: Match | Market | Prediction | Odds
            </Text>

            <Text style={styles.label}>Combined odds</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter total odds"
              placeholderTextColor="#8995aa"
              keyboardType="decimal-pad"
              value={odds}
              onChangeText={setOdds}
            />

            {/* YOU TYPE YOUR OWN SELLING PRICE */}
            <Text style={styles.label}>Selling price (GH₵)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your selling price"
              placeholderTextColor="#8995aa"
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
            />

            <Text style={styles.label}>SportyBet booking code</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter booking code"
              placeholderTextColor="#8995aa"
              value={bookingCode}
              onChangeText={setBookingCode}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.description]}
              placeholder="Add ticket details"
              placeholderTextColor="#8995aa"
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <Pressable
              style={styles.button}
              onPress={createTicket}
              disabled={loading}
            >
              <Text style={styles.buttonText}>CREATE TICKET</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>SAVED TICKETS</Text>

            <Pressable
              style={styles.refreshButton}
              onPress={() => loadTickets(token)}
              disabled={loading}
            >
              <Text style={styles.buttonText}>REFRESH TICKETS</Text>
            </Pressable>

            {tickets.length === 0 ? (
              <Text style={styles.empty}>No tickets found yet.</Text>
            ) : (
              tickets.map(ticket => {
                const selectionsForTicket = adminSelections.filter(
                  item => String(item.ticket_id) === String(ticket.id)
                );

                return (
                  <View key={String(ticket.id)} style={styles.ticket}>
                    <Text style={styles.ticketTitle}>{ticket.title}</Text>

                    <Text style={styles.ticketInfo}>
                      Selections: {ticket.selections}
                    </Text>

                    <Text style={styles.ticketInfo}>
                      Combined odds: {ticket.total_odds}
                    </Text>

                    <Text style={styles.ticketInfo}>
                      Price: GH₵{ticket.price}
                    </Text>

                    <Text style={styles.status}>
                      Approval: {ticket.approved ? 'Approved' : 'Pending'}
                    </Text>

                    <Text style={styles.status}>
                      Publication: {ticket.published ? 'Published' : 'Not published'}
                    </Text>

                    <Text style={styles.label}>UPDATE MATCH STATUSES</Text>

                    {selectionsForTicket.length === 0 ? (
                      <Text style={styles.ticketInfo}>
                        No saved match selections found.
                      </Text>
                    ) : (
                      selectionsForTicket.map((selection, index) => (
                        <View
                          key={String(selection.id || index)}
                          style={styles.adminMatch}
                        >
                          <Text style={styles.selectionNumber}>
                            {index + 1}. {selection.match_name}
                          </Text>

                          <Text
                            style={[
                              styles.matchStatus,
                              {
                                color: statusColor(
                                  selection.status || 'Pending'
                                ),
                              },
                            ]}
                          >
                            CURRENT: {(selection.status || 'Pending').toUpperCase()}
                          </Text>

                          <View style={styles.statusButtons}>
                            {['Pending', 'Live', 'Won', 'Lost'].map(status => (
                              <Pressable
                                key={status}
                                style={[
                                  styles.statusButton,
                                  selection.status === status &&
                                    styles.statusButtonSelected,
                                  status === 'Won' && styles.wonButton,
                                  status === 'Lost' && styles.lostButton,
                                ]}
                                disabled={loading}
                                onPress={() => updateMatchStatus(selection, status)}
                              >
                                <Text style={styles.statusButtonText}>
                                  {status}
                                </Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      ))
                    )}

                    {!ticket.approved && (
                      <Pressable
                        style={styles.approveButton}
                        disabled={loading}
                        onPress={() =>
                          Alert.alert(
                            'Approve ticket?',
                            'Have you checked this ticket?',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Approve',
                                onPress: () =>
                                  updateTicket(
                                    ticket,
                                    { approved: true },
                                    'Ticket approved.'
                                  ),
                              },
                            ]
                          )
                        }
                      >
                        <Text style={styles.buttonText}>APPROVE TICKET</Text>
                      </Pressable>
                    )}

                    {ticket.approved && !ticket.published && (
                      <Pressable
                        style={styles.publishButton}
                        disabled={loading}
                        onPress={() =>
                          Alert.alert(
                            'Publish ticket?',
                            'This makes the ticket available to customers.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Publish',
                                onPress: () =>
                                  updateTicket(
                                    ticket,
                                    { published: true },
                                    'Ticket published.'
                                  ),
                              },
                            ]
                          )
                        }
                      >
                        <Text style={styles.buttonText}>PUBLISH TICKET</Text>
                      </Pressable>
                    )}

                    {/* DELETE BUTTON ON EVERY SAVED TICKET */}
                    <Pressable
                      style={styles.deleteCompletedButton}
                      disabled={loading}
                      onPress={() => clearCompletedTicket(ticket)}
                    >
                      <Text style={styles.buttonText}>DELETE TICKET</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => setPage('home')}
          >
            <Text style={styles.backText}>BACK HOME</Text>
          </Pressable>

          <Pressable
            style={styles.logout}
            onPress={() => {
              setToken('');
              setTickets([]);
              setAdminSelections([]);
              setPassword('');
              setPage('home');
            }}
          >
            <Text style={styles.logoutText}>ADMIN LOG OUT</Text>
          </Pressable>
        </>
      )}

      {loading && (
        <ActivityIndicator
          color="#36a8ff"
          size="large"
          style={{ margin: 15 }}
        />
      )}

      <Text style={styles.footer}>
        PREDICT SMART. PLAY RESPONSIBLY.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06152e' },
  content: { padding: 20, paddingTop: 45 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  brand: { flex: 1 },
  logo: {
    color: '#fff',
    fontSize: 27,
    fontWeight: '900',
  },
  subtitle: {
    color: '#31a8ff',
    fontSize: 19,
    fontWeight: 'bold',
  },
  menuButton: {
    backgroundColor: '#087fe5',
    padding: 12,
    borderRadius: 9,
  },
  menuButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  menu: {
    backgroundColor: '#193b66',
    padding: 16,
    borderRadius: 12,
    marginBottom: 18,
  },
  menuUsername: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  menuEmail: {
    color: '#a9c9ee',
    marginTop: 4,
    marginBottom: 10,
  },
  menuItem: {
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: '#365477',
  },
  menuText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  card: {
    backgroundColor: '#10284b',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  heading: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  info: { color: '#d8e7ff', marginBottom: 12 },
  label: {
    color: '#d8e7ff',
    marginBottom: 8,
    marginTop: 12,
    fontWeight: 'bold',
  },
  hint: {
    color: '#a9c9ee',
    fontSize: 12,
    marginBottom: 8,
    lineHeight: 18,
  },
  input: {
    backgroundColor: '#fff',
    color: '#111',
    padding: 14,
    borderRadius: 9,
    marginBottom: 10,
  },
  selectionInput: {
    minHeight: 150,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#087fe5',
    padding: 16,
    borderRadius: 10,
    marginTop: 18,
  },
  adminHomeButton: {
    backgroundColor: '#16834b',
    padding: 16,
    borderRadius: 10,
    marginTop: 12,
  },
  refreshButton: {
    backgroundColor: '#087fe5',
    padding: 12,
    borderRadius: 9,
    marginBottom: 15,
  },
  payButton: {
    backgroundColor: '#D4A017',
    padding: 15,
    borderRadius: 9,
    marginTop: 14,
  },
  verifyButton: {
    backgroundColor: '#087fe5',
    padding: 15,
    borderRadius: 9,
    marginTop: 14,
  },
  approveButton: {
    backgroundColor: '#16834b',
    padding: 13,
    borderRadius: 9,
    marginTop: 14,
  },
  publishButton: {
    backgroundColor: '#7B3FC6',
    padding: 13,
    borderRadius: 9,
    marginTop: 14,
  },
  deleteCompletedButton: {
    backgroundColor: '#b52d37',
    padding: 14,
    borderRadius: 9,
    marginTop: 12,
  },
  completedNotice: {
    color: '#65d6a0',
    fontWeight: 'bold',
    marginTop: 15,
    textAlign: 'center',
  },
  copyButton: {
    backgroundColor: '#16834b',
    padding: 14,
    borderRadius: 9,
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '900',
    fontSize: 15,
  },
  ticket: {
    backgroundColor: '#193b66',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  ticketTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  ticketInfo: {
    color: '#d8e7ff',
    marginBottom: 5,
  },
  customerPrice: {
    color: '#65d6a0',
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 10,
  },
  locked: {
    color: '#ffd36a',
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
  },
  reference: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  unlockedBox: {
    backgroundColor: '#10284b',
    padding: 12,
    borderRadius: 9,
    marginTop: 14,
  },
  unlockedHeading: {
    color: '#65d6a0',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 8,
  },
  bookingCode: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 10,
  },
  selectionRow: {
    borderTopWidth: 1,
    borderTopColor: '#365477',
    paddingTop: 10,
    marginTop: 8,
  },
  selectionNumber: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 6,
  },
  prediction: {
    color: '#65d6a0',
    fontWeight: 'bold',
    marginBottom: 5,
  },

  matchRow: {
    backgroundColor: '#10284b',
    padding: 11,
    borderRadius: 8,
    marginBottom: 8,
  },
  matchTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchName: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  matchStatus: {
    fontWeight: '900',
    fontSize: 10,
  },
  lockedPrediction: {
    color: '#ffd36a',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 7,
  },

  adminMatch: {
    backgroundColor: '#10284b',
    padding: 10,
    borderRadius: 8,
    marginTop: 9,
  },
  statusButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 9,
  },
  statusButton: {
    backgroundColor: '#365477',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 7,
  },
  statusButtonSelected: {
    borderWidth: 2,
    borderColor: '#fff',
  },
  wonButton: { backgroundColor: '#16834b' },
  lostButton: { backgroundColor: '#b52d37' },
  statusButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  status: {
    color: '#70c4ff',
    marginTop: 6,
    fontWeight: 'bold',
  },
  empty: {
    color: '#d8e7ff',
    textAlign: 'center',
    padding: 15,
  },
  description: {
    minHeight: 75,
    textAlignVertical: 'top',
  },
  backButton: {
    padding: 14,
    marginTop: 10,
    marginBottom: 15,
    backgroundColor: '#193b66',
    borderRadius: 9,
  },
  backText: {
    color: '#a9c9ee',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  logout: {
    padding: 12,
    marginTop: 10,
  },
  logoutText: {
    color: '#a9c9ee',
    textAlign: 'center',
  },
  footer: {
    color: '#7893b8',
    textAlign: 'center',
    marginTop: 25,
    marginBottom: 30,
  },
});
