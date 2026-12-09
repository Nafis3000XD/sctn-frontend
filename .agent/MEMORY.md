# SCTN frontend memory

This branch contains the SQLite-backed local demo. The matching component uses the same branch name. The assistant uses Groq Qwen 3.8 27B for general chat. Keep the Groq key in the backend environment. The VM setup uses no local model container. The default branch contains the existing deployment variant.

The optimized update keeps Groq as the chat provider. Load the assistant upon first open and use the branded sidebar and favicon. Fetch admin data by page, refresh verifier grants only on the grants page, and stop background polling while hidden. Add admin correction alerts and keep delayed support replies scoped to their original conversation. Remove the unused Vercel CLI dependency and orphaned assets.

The optimized VM branch serves the SPA through Caddy. Removed the unused Netlify and Vercel rewrite files.

Match the sign-in reference, use the updated SCTN logo, and report server-side database status. Distinguish invalid credentials from API routing errors.
