(() => {
  let days = 7;
  const number = value => Number(value || 0).toLocaleString();
  const metrics = [['visitors','Visitors'],['previousVisitors','Visitors in prior period'],['sessions','Sessions'],['views','Pageviews'],['cards','Bingo cards started'],['clicks','Episode link clicks']];

  function panel() {
    setTimeout(() => { refresh(); campaign(); }, 0);
    return `<section class="section card card-pad" id="website-traffic" aria-labelledby="website-traffic-title">
      <h2 id="website-traffic-title">Website Traffic</h2>
      <label for="website-traffic-range">Date range</label>
      <select id="website-traffic-range" onchange="clWebsiteTraffic.range(this.value)">
        <option value="7" ${days===7?'selected':''}>Last 7 days</option>
        <option value="30" ${days===30?'selected':''}>Last 30 days</option>
      </select>
      <p class="subtle">Includes today in Mountain Time. Visitors are estimates by browser. Historical totals may include host visits and tests. Internal mode excludes new activity only.</p>
      <details open>
        <summary><strong>Host and testing traffic</strong></summary>
        <p>Nick and Jenny: enable internal mode on every phone, computer, and browser you use for production or testing. It excludes new pageviews, card starts, and episode clicks, without affecting game play or submissions.</p>
        <p><a class="secondary" href="https://cheeselouisepod.com/?cl_tracking=internal" target="_blank" rel="noopener noreferrer">Exclude this browser — Website</a> <a class="secondary" href="https://bingo.cheeselouisepod.com/?cl_tracking=internal" target="_blank" rel="noopener noreferrer">Exclude this browser — Bingo</a></p>
        <p class="subtle">Open both links and confirm the internal-mode message. Normally the setting is shared across both sites. Repeat on other devices and after clearing browser data. To test public analytics again, use both restore links.</p>
        <p><a href="https://cheeselouisepod.com/?cl_tracking=public" target="_blank" rel="noopener noreferrer">Restore website tracking</a> · <a href="https://bingo.cheeselouisepod.com/?cl_tracking=public" target="_blank" rel="noopener noreferrer">Restore Bingo tracking</a></p>
        <p class="subtle">Raw historical events are retained. Future host traffic is not recorded; obvious crawler user agents are also excluded. These filters are not a guarantee that all remaining visitors are strangers.</p>
      </details>
      <details>
        <summary><strong>Build a trackable social link</strong></summary>
        <p class="subtle">Use a unique campaign name for each post. For Reddit, include the subreddit in the campaign (for example: reddit_hallmarkfans_bingo_launch). HQ records source and campaign, not utm_content.</p>
        <label for="traffic-destination">Destination</label>
        <select id="traffic-destination" onchange="clWebsiteTraffic.campaign()">
          <option value="https://cheeselouisepod.com/">Cheese Louise website</option>
          <option value="https://bingo.cheeselouisepod.com/">Romantiverse Bingo</option>
          <option value="https://cheeselouisepod.com/grit-whimsy.html">Grit Whimsy</option>
        </select>
        <label for="traffic-source">Platform</label>
        <select id="traffic-source" onchange="clWebsiteTraffic.campaign()">
          <option>instagram</option><option>facebook</option><option>reddit</option><option>youtube</option><option>email</option><option>other</option>
        </select>
        <label for="traffic-campaign">Campaign / post name</label>
        <input id="traffic-campaign" type="text" maxlength="100" placeholder="reddit_hallmarkfans_bingo_launch" oninput="clWebsiteTraffic.campaign()">
        <label for="traffic-campaign-url">Share this link</label>
        <input id="traffic-campaign-url" type="url" readonly value="">
        <button class="secondary" type="button" onclick="clWebsiteTraffic.copyCampaign()">Copy link</button>
        <p id="traffic-campaign-status" role="status" class="subtle"></p>
      </details>
      <p data-traffic-status role="status">Loading website traffic…</p>
      <div data-traffic-report></div>
    </section>`;
  }

  function list(parent, title, items) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    parent.append(heading);
    const results = document.createElement(items.length ? 'ul' : 'p');
    if (!items.length) results.textContent = 'Nothing recorded yet.';
    for (const item of items) {
      const line = document.createElement('li');
      line.textContent = item;
      results.append(line);
    }
    parent.append(results);
  }

  async function refresh() {
    const panel = document.getElementById('website-traffic');
    if (!panel || !workspace?.id) return;
    const range = days;
    const status = panel.querySelector('[data-traffic-status]');
    const report = panel.querySelector('[data-traffic-report]');
    status.textContent = 'Loading website traffic…';
    report.replaceChildren();
    try {
      const {data,error} = await db.rpc('website_traffic_report',{p_workspace:workspace.id,p_days:range});
      if (!panel.isConnected || range !== days) return;
      if (error || !data) throw new Error('Report unavailable');
      status.textContent = data.views ? '' : 'No pageviews recorded for this date range yet.';
      list(report,'Traffic summary',metrics.map(([key,label]) => label + ' · ' + number(data[key])));
      list(report,'Visitors by site',[
        'Cheese Louise website · ' + number(data.hosts.website),
        'Romantiverse Bingo · ' + number(data.hosts.bingo)
      ]);
      list(report,'Top traffic sources and campaigns',data.sources.map(row => [row.source,row.campaign,number(row.sessions) + ' sessions'].filter(Boolean).join(' · ')));
      if (Array.isArray(data.reddit_campaigns)) {
        list(report,'Reddit campaigns',data.reddit_campaigns.map(row => [
          row.campaign, number(row.sessions) + ' sessions', number(row.pageviews) + ' pageviews',
          number(row.cards) + ' Bingo cards started', number(row.clicks) + ' episode link clicks'
        ].join(' · ')));
        const note = document.createElement('p');
        note.className = 'subtle';
        note.textContent = 'Includes every Reddit-tagged campaign in the selected period, including test campaigns. Sessions count distinct browsers’ sessions with a tagged pageview; card starts and clicks count tagged events. A session can appear under more than one campaign.';
        report.append(note);
      }
      list(report,'Recent Bingo square suggestions',data.suggestions.map(row => [row.trope,row.movie].filter(Boolean).join(' · ')));
      list(report,'Recent cocktail ideas', (data.cocktail_suggestions || []).map(row => [row.name,row.movie,row.ingredients,row.method].filter(Boolean).join(' · ')));
    } catch {
      if (!panel.isConnected || range !== days) return;
      status.textContent = 'Website traffic is temporarily unavailable.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Retry';
      retry.addEventListener('click',refresh);
      report.append(retry);
    }
  }
  function campaign() {
    const destination = document.getElementById('traffic-destination');
    const source = document.getElementById('traffic-source');
    const name = document.getElementById('traffic-campaign');
    const output = document.getElementById('traffic-campaign-url');
    if (!destination || !source || !name || !output) return;
    const normalized = name.value.trim().toLowerCase().replace(/[^a-z0-9_.-]+/g, '_').slice(0, 100);
    const url = new URL(destination.value);
    url.searchParams.set('utm_source', source.value);
    url.searchParams.set('utm_medium', source.value === 'email' ? 'email' : 'organic_social');
    if (normalized) url.searchParams.set('utm_campaign', normalized);
    output.value = url.toString();
    document.getElementById('traffic-campaign-status').textContent = '';
  }
  async function copyCampaign() {
    campaign();
    const output = document.getElementById('traffic-campaign-url');
    const status = document.getElementById('traffic-campaign-status');
    if (!output || !status) return;
    try { await navigator.clipboard.writeText(output.value); status.textContent = 'Link copied.'; }
    catch { output.focus(); output.select(); status.textContent = 'Link selected. Copy it using your browser.'; }
  }
  window.clWebsiteTraffic = {panel,campaign,copyCampaign,range(value) {days = Number(value);refresh();}};
})();
