import Script from 'next/script';

/**
 * The visitor tracker on every page (public/demos/_shared/trace-track.js → the
 * /admin dashboard), and Microsoft Clarity for recordings and heatmaps when
 * NEXT_PUBLIC_CLARITY_ID is set. Clarity skips the same visitors the tracker
 * does: automated browsers, Lighthouse, the owner and the dashboard's preview.
 */
export function SiteTracking() {
  const clarity = process.env.NEXT_PUBLIC_CLARITY_ID;
  return (
    <>
      <Script src="/demos/_shared/trace-track.js" strategy="afterInteractive" />
      {clarity ? (
        <Script id="clarity" strategy="lazyOnload">
          {`(function(c,l,a,r,i){try{if(navigator.webdriver||/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)||localStorage.getItem('trace_optout')==='1'||/[?&]__notrack/.test(location.search))return}catch(e){}c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};var t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;var y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script",${JSON.stringify(clarity)});`}
        </Script>
      ) : null}
    </>
  );
}
