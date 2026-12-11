// By The_headphones
//
// GameHub accounts, backed by Supabase Auth.
// Signed-in players can save games; saved games are stored in the
// `saved_games` table and protected by row level security, so each
// player can only see and change their own.
//
// The URL and publishable key below are meant to be public: they only
// allow what the database's row level security policies allow.

const Accounts = (() => {

    const SUPABASE_URL = "https://xfxoxojmivmwkjevxnoi.supabase.co";
    const SUPABASE_KEY = "sb_publishable_OsheZuGVunEWgQ2ZUqYEaQ_q-20cysH";

    const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

    const listeners = new Set();

    const state = {
        ready: false,
        user: null,
        username: null,
        // True once this player's saved games have been fetched.
        loaded: false,
        saved: new Set()
    };

    let client = null;

    try {
        client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                // Works when the confirmation email is opened on another device or browser.
                flowType: "implicit"
            }
        });
    } catch (error) {
        console.error("Accounts are unavailable:", error);
    }


    function notify() {
        listeners.forEach(listener => listener(state));
    }

    function onChange(listener) {
        listeners.add(listener);
        listener(state);
    }


    async function loadAccountData(user) {

        const [profile, saved] = await Promise.all([
            client.from("profiles").select("username").eq("id", user.id).maybeSingle(),
            client.from("saved_games").select("game_id")
        ]);

        // Ignore results for a session that has since changed.
        if (!state.user || state.user.id !== user.id) {
            return;
        }

        state.username =
            (profile.data && profile.data.username) ||
            (user.user_metadata && user.user_metadata.username) ||
            (user.email || "player").split("@")[0];

        state.saved = new Set(
            (saved.data || []).map(row => row.game_id)
        );

        state.loaded = true;

        if (profile.error) console.error("Could not load profile:", profile.error);
        if (saved.error) console.error("Could not load saved games:", saved.error);

        notify();
    }


    if (client) {

        client.auth.onAuthStateChange((event, session) => {

            const user = session ? session.user : null;
            const changedUser = (user && user.id) !== (state.user && state.user.id);

            state.ready = true;
            state.user = user;

            if (!user) {
                state.username = null;
                state.loaded = false;
                state.saved = new Set();
            } else if (changedUser) {
                // Show the name from sign-up right away; the profile confirms it shortly.
                state.username = (user.user_metadata && user.user_metadata.username) || null;
                state.loaded = false;
                state.saved = new Set();
            }

            notify();

            // Supabase asks that no other Supabase calls run inside this callback.
            if (user && changedUser) {
                setTimeout(() => loadAccountData(user), 0);
            }
        });

    } else {
        state.ready = true;
    }


    /*
        Sign up, sign in, sign out
    */

    function friendlyError(error) {

        const message = (error && error.message) || String(error);

        if (/invalid login credentials/i.test(message)) {
            return "That email and password don't match an account.";
        }

        if (/email not confirmed/i.test(message)) {
            return "Confirm your email first: open the link we sent you.";
        }

        if (/already registered|already been registered/i.test(message)) {
            return "There's already an account with that email. Try signing in.";
        }

        if (/rate limit|too many/i.test(message)) {
            return "Too many attempts. Wait a few minutes and try again.";
        }

        if (/database error saving new user/i.test(message)) {
            return "That username was just taken. Pick another one.";
        }

        if (/failed to fetch|network/i.test(message)) {
            return "Couldn't reach the account server. Check your connection.";
        }

        return message;
    }


    async function usernameTaken(username) {

        const { data, error } = await client
            .from("profiles")
            .select("id")
            .eq("username", username)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return Boolean(data);
    }


    async function signUp({ username, email, password }) {

        if (!client) {
            throw new Error("Accounts are unavailable right now.");
        }

        username = username.trim().toLowerCase();

        if (!USERNAME_PATTERN.test(username)) {
            throw new Error("Usernames are 3 to 20 letters, numbers or underscores.");
        }

        try {

            if (await usernameTaken(username)) {
                throw new Error("That username is taken. Pick another one.");
            }

            const { data, error } = await client.auth.signUp({
                email: email.trim(),
                password,
                options: {
                    data: { username },
                    emailRedirectTo: location.origin + location.pathname
                }
            });

            if (error) {
                throw error;
            }

            // No session means the project wants the email confirmed first.
            return { needsConfirmation: !data.session };

        } catch (error) {
            throw new Error(friendlyError(error));
        }
    }


    async function signIn({ email, password }) {

        if (!client) {
            throw new Error("Accounts are unavailable right now.");
        }

        const { error } = await client.auth.signInWithPassword({
            email: email.trim(),
            password
        });

        if (error) {
            throw new Error(friendlyError(error));
        }
    }


    async function signOut() {

        if (client) {
            await client.auth.signOut();
        }
    }


    /*
        Saved games
    */

    function isSaved(gameId) {
        return state.saved.has(gameId);
    }


    async function toggleSaved(gameId) {

        if (!state.user) {
            throw new Error("Sign in to save games.");
        }

        const wasSaved = state.saved.has(gameId);

        // Update right away, and undo it if the server says no.
        wasSaved ? state.saved.delete(gameId) : state.saved.add(gameId);
        notify();

        const request = wasSaved
            ? client.from("saved_games").delete().eq("user_id", state.user.id).eq("game_id", gameId)
            : client.from("saved_games").insert({ user_id: state.user.id, game_id: gameId });

        const { error } = await request;

        // Saving something that's already saved (e.g. from another tab) is fine.
        if (error && error.code !== "23505") {

            wasSaved ? state.saved.add(gameId) : state.saved.delete(gameId);
            notify();

            throw new Error(friendlyError(error));
        }
    }


    return {
        available: Boolean(client),
        state,
        onChange,
        signUp,
        signIn,
        signOut,
        isSaved,
        toggleSaved,
        USERNAME_PATTERN
    };

})();
