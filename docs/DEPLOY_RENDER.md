# Deploy on Render (free)

[`render.yaml`](../render.yaml) describes two free web services: **noonshift** (the web app) and **noonshift-api** (the Python API).

## Steps

1. Sign in at [dashboard.render.com](https://dashboard.render.com) with GitHub.
2. Choose **New**, then **Blueprint**, and pick this repository. If it is not listed, its owner must give Render access, or you can fork it.
3. Press **Deploy Blueprint**. Render installs the packages, loads the example factories and builds the app.
4. Open the **noonshift** service and click its `onrender.com` address.
5. Check `/city` and `/grid`. If they show no data, open **noonshift-api** to wake it, then choose **Manual Deploy** on **noonshift**.

Automatic deploys are off to save free build minutes. After a push, press **Manual Deploy**.

## Good to know

* **Both services sleep after 15 minutes.** Waking takes about a minute each. Before a demo, open the site and then `/grid`.
* **Data resets.** The example factories are reloaded. Plant data stays in memory unless you set `DATABASE_URL` on **noonshift** to a Postgres address.
* **The demo PINs are public.** Set `OWNER_PIN`, `SUPERVISOR_PIN` and `MISTRI_PIN` for anything other than a demo.
* **The Python API has no sign-in.** Free services cannot be private, so use example data only.
* **Memory.** In a local test of these builds, the API used about 260 MB and the web app about 120 MB, against a limit of 512 MB each.
