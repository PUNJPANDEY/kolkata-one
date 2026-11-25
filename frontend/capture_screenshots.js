import puppeteer from 'puppeteer';
import path from 'path';

const ASSETS_DIR = 'C:/Users/PUNJ PANDEY/.gemini/antigravity/scratch/kolkata-one/proof_of_prototype/assets';
const APP_URL = 'http://127.0.0.1:5173/';

async function capture() {
  console.log('Launching browser for prototype screenshots...');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1600,1050'],
    defaultViewport: { width: 1440, height: 960, deviceScaleFactor: 2 } // 2x retina crispness
  });

  const page = await browser.newPage();
  
  // 1. Landing Page
  console.log('Navigating to Landing Page...');
  await page.goto(APP_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_01_landing.png') });
  console.log('Captured screen_01_landing.png');

  // 2. Dashboard
  console.log('Navigating to Dashboard...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Dashboard'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_02_dashboard.png') });
  console.log('Captured screen_02_dashboard.png');

  // 3. Planner (Fastest)
  console.log('Navigating to Planner...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Plan Journey'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  
  // Click "Fastest"
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Fastest'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_03_planner_fastest.png') });
  console.log('Captured screen_03_planner_fastest.png');

  // 4. Planner (Cheapest)
  console.log('Switching to Cheapest preference...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Cheapest'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_04_planner_cheapest.png') });
  console.log('Captured screen_04_planner_cheapest.png');

  // 5. Itinerary Modal
  console.log('Opening Detailed Itinerary Modal...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('View Full Itinerary'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_05_modal_itinerary.png') });
  console.log('Captured screen_05_modal_itinerary.png');

  // Close modal
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Close Itinerary'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // 6. Explore Locations
  console.log('Navigating to Explore Locations...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Explore Locations'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_06_explore.png') });
  console.log('Captured screen_06_explore.png');

  // 7. Mobility Insights
  console.log('Navigating to Mobility Insights...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Mobility Insights'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1800));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_07_insights.png') });
  console.log('Captured screen_07_insights.png');

  // 8. About Us
  console.log('Navigating to About Us...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('About Us'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ASSETS_DIR, 'screen_08_about.png') });
  console.log('Captured screen_08_about.png');

  await browser.close();
  console.log('All screenshots captured successfully!');
}

capture().catch(err => {
  console.error('Capture failed:', err);
  process.exit(1);
});
