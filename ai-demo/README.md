# Santa wishlist AI demo

Run from the project root with Node.js 20 or newer.

```sh
node ai-demo/santa.mjs
```

The default demo uses sample output and needs no account. The live demo uses a
fixed fictional letter for an adult developer to test from the terminal. Set
`GEMINI_MODEL` to a structured-output model available to your Google AI Studio
project. On macOS, enter the key without printing it or adding it to shell history.

```sh
read -rs GEMINI_API_KEY
export GEMINI_API_KEY
GEMINI_MODEL=your-model-id node ai-demo/santa.mjs --live
unset GEMINI_API_KEY
```

Use the existing Supabase Auth flow for parent accounts. For dashboard
integration, `gifts` is the list to map to the team's purchase-tracking
records. Each gift includes its details, store search links, an initial
purchase status, and a null price until actual retailer data is available.
`reply` is the separate Santa message. The demo performs no database writes.

Google's Gemini API terms restrict use in apps directed toward or likely to
be accessed by people under 18. This terminal demo is separate from the
child-facing mailbox and only processes the fictional sample.
