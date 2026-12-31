// <nl-loader label="Loading games"></nl-loader> fits an inline slot.
// Add fullscreen for a page overlay. Call await loader.finish() when ready.
(() => {
  if (customElements.get('nl-loader')) return;
  const spark='<svg viewBox="-100 -100 200 200"><path d="M-21-76C-14-99 14-99 21-76C31-44 44-31 76-21C99-14 99 14 76 21C44 31 31 44 21 76C14 99-14 99-21 76C-31 44-44 31-76 21C-99 14-99-14-76-21C-44-31-31-44-21-76Z"/></svg>';
  const template = document.createElement('template');
  template.innerHTML = `
    <style>
      :host{display:inline-grid;place-items:center;vertical-align:middle;
        color:var(--loader-color,#f1df69);width:var(--loader-size,56px);aspect-ratio:1}
      :host([hidden]){display:none}
      :host([fullscreen]){position:fixed;inset:0;width:auto;height:auto;aspect-ratio:auto;
        z-index:1000;background:var(--loader-background,#050505);pointer-events:none;
        --loader-size:clamp(74px,12vmin,126px);
        align-content:center;gap:clamp(16px,2.5vmin,28px)}
      .meter{display:none}
      :host([fullscreen][progress]) .meter{
        display:flex;align-items:center;gap:13px;
        width:min(76vw,clamp(194px,29vmin,300px));
        font:600 clamp(12px,1.5vmin,15px)/1.2 Figtree,Arial,sans-serif;
        font-variant-numeric:tabular-nums;
      }
      .meter span{flex:1;background:#f1df6933;height:3px;border-radius:3px;overflow:hidden}
      .meter i{display:block;background:currentColor;height:100%;transform-origin:left;border-radius:3px}
      .meter output{min-width:4ch;text-align:right}
      @media(prefers-reduced-motion:no-preference){
        .meter i{transition:transform 85ms linear}
      }
      .wordmark{display:none}
      :host([fullscreen]) .wordmark{
        display:block;width:min(76vw,clamp(194px,29vmin,300px));height:auto;
        fill:currentColor
      }
      .system{position:relative;width:var(--loader-size,56px);aspect-ratio:1;display:grid;place-items:center}
      .sun{width:38%;height:38%;border-radius:50%;background:currentColor}
      .ring{position:absolute;inset:0;rotate:-16deg}
      .track{position:absolute;left:50%;top:50%;translate:-50% -50%;
        width:100%;height:44%;border-radius:50%;box-shadow:0 0 0 1px #f1df6954}
      :host([fullscreen]) .ring{inset:0 -50%}
      :host([fullscreen]) .track{height:78%}
      .track i{position:absolute;left:0;top:0;fill:currentColor;
        width:calc(var(--loader-size,56px) * .15);aspect-ratio:1;
        offset-path:ellipse(50% 50% at 50% 50%);offset-rotate:32deg;
        offset-distance:4%}
      .track svg{display:block;width:100%}
      .track span{position:absolute;inset:0;rotate:180deg;color:#fff9cb}
      @media(prefers-reduced-motion:no-preference){
        .track i{animation:orbit 2.65s linear infinite}
        .sun{animation:pulse 1.08s ease-in-out infinite alternate}
        @keyframes orbit{to{offset-distance:calc(var(--phase,8%) + 100%)}}
        @keyframes pulse{from{transform:scale(.55)}to{transform:scale(1)}}
      }
      :host([variant="spark"]) .ring,:host([variant="trail"]) .ring{display:none}
      :host(:not([variant])),:host([variant="spark"]){--spark-size:54%}
      :host([variant="spark"]){--spark-size:68%}
      :host(:not([variant])) .sun,:host([variant="spark"]) .sun{width:var(--spark-size);height:var(--spark-size);background:none;display:grid;place-items:center}
      .sun svg{display:none}
      :host(:not([variant])) .sun svg,:host([variant="spark"]) .sun svg{display:block;fill:currentColor;width:100%}
      :host([variant="trail"]) .sun{width:16%;height:16%;box-shadow:-18px 0 currentColor,18px 0 currentColor}
      @media(prefers-reduced-motion:no-preference){
        :host(:not([variant])) .sun,:host([variant="spark"]) .sun{animation:twist 1.65s cubic-bezier(.65,0,.32,1) infinite}
        @keyframes twist{0%{transform:rotate(16deg)}50%{transform:rotate(61deg) scale(.56);opacity:.6}100%{transform:rotate(106deg)}}
        :host([variant="trail"]) .sun{animation:trail 1.2s ease-in-out infinite}
        @keyframes trail{
          0%,100%{box-shadow:-18px 0,18px 0}
          25%{box-shadow:-18px -8px,18px 0}
          50%{transform:translateY(-8px);box-shadow:-18px 8px,18px 8px}
          75%{box-shadow:-18px 0,18px -8px}
        }
      }
    </style>
    <div class="system" aria-hidden="true"><div class="ring">
      <div class="track"><i>${spark}</i><span><i>${spark}</i></span></div>
    </div><div class="sun">${spark}</div></div>
    <!-- Keep the approved wordmark independent of the spinning spark. -->
    <svg class="wordmark" aria-hidden="true" viewBox="-1 -1 2383 176">
<g class="letter" style="--i:0"><path d="M0 152V22Q0 0 22 0H52Q67 0 76 16L104 64Q109 73 109 62V22Q109 0 131 0H152Q174 0 174 22V152Q174 174 152 174H124Q107 174 98 158L70 110Q65 101 65 112V152Q65 174 43 174H22Q0 174 0 152Z" />
</g><g class="letter" style="--i:1"><path transform="translate(186 0)" d="M24 0H121Q145 0 145 24V27Q145 51 121 51H72Q64 51 64 58Q64 65 72 65H111Q133 65 133 87Q133 109 111 109H72Q64 109 64 116Q64 123 72 123H121Q145 123 145 147V150Q145 174 121 174H24Q0 174 0 150V24Q0 0 24 0Z" />
</g><g class="letter" style="--i:2"><path transform="translate(343 0)" d="M0 22Q0 0 22 0H42Q64 0 64 22V91Q64 99 70 90L89 60Q108 32 127 60L146 90Q152 99 152 91V22Q152 0 174 0H194Q216 0 216 22V150Q216 174 192 174H164Q145 174 136 159L112 122Q108 115 104 122L80 159Q71 174 52 174H24Q0 174 0 150Z" />
</g><g class="letter" style="--i:3"><path transform="translate(620 0)" d="M0 22Q0 0 22 0H46Q68 0 68 22V100Q68 117 85 117H120Q142 117 142 139V152Q142 174 120 174H22Q0 174 0 152Z" />
</g><g class="letter" style="--i:4"><rect x="774" width="68" height="174" rx="22" />
</g><g class="letter" style="--i:5"><g transform="translate(854 0)"><path d="M64 0H150Q173 0 173 24V30Q173 53 150 53H92Q68 53 68 76V100Q68 122 89 122H102Q112 122 112 114Q112 106 103 106H98Q82 106 82 89V84Q82 65 101 65H151Q175 65 175 89V121Q175 174 122 174H64Q0 174 0 110V64Q0 0 64 0Z" /></g>
</g><g class="letter" style="--i:6"><path transform="translate(1041 0)" d="M0 22Q0 0 22 0H44Q66 0 66 22V51Q66 58 73 58H107Q114 58 114 51V22Q114 0 136 0H158Q180 0 180 22V152Q180 174 158 174H136Q114 174 114 152V123Q114 116 107 116H73Q66 116 66 123V152Q66 174 44 174H22Q0 174 0 152Z" />
</g><g class="letter" style="--i:7"><path transform="translate(1233 0)" d="M0 22Q0 0 22 0H140Q162 0 162 22V37Q162 59 140 59H123Q115 59 115 67V152Q115 174 93 174H69Q47 174 47 152V67Q47 59 39 59H22Q0 59 0 37Z" />
</g><g class="letter-group" transform="translate(1456 0)">
<g class="letter" style="--i:8"><path d="M64 0H150Q173 0 173 24V30Q173 53 150 53H92Q68 53 68 76V100Q68 122 89 122H102Q112 122 112 114Q112 106 103 106H98Q82 106 82 89V84Q82 65 101 65H151Q175 65 175 89V121Q175 174 122 174H64Q0 174 0 110V64Q0 0 64 0Z" />
</g><g class="letter" style="--i:9"><path transform="translate(187 0)" fill-rule="evenodd" d="M0 150Q0 145 3 136L39 26Q47 0 73 0H112Q138 0 146 26L182 136Q185 145 185 150Q185 174 160 174H143Q122 174 117 155Q115 146 106 146H79Q70 146 68 155Q63 174 42 174H25Q0 174 0 150Z M79 89Q76 99 86 99H99Q109 99 106 89L98 60Q93 47 87 60Z" />
</g><g class="letter" style="--i:10"><path transform="translate(384 0)" d="M0 151V24Q0 0 24 0H52Q70 0 79 16L101 54Q105 61 109 54L131 16Q140 0 158 0H186Q210 0 210 24V151Q210 174 187 174H170Q147 174 147 151V110Q147 101 142 109L125 136Q105 164 85 136L68 109Q63 101 63 110V151Q63 174 40 174H23Q0 174 0 151Z" />
</g><g class="letter" style="--i:11"><path transform="translate(606 0)" d="M24 0H121Q145 0 145 24V27Q145 51 121 51H72Q64 51 64 58Q64 65 72 65H111Q133 65 133 87Q133 109 111 109H72Q64 109 64 116Q64 123 72 123H121Q145 123 145 147V150Q145 174 121 174H24Q0 174 0 150V24Q0 0 24 0Z" />
</g><g class="letter" style="--i:12"><path transform="translate(763 0)" d="M55 0H136Q158 0 158 23V26Q158 49 136 49H76Q67 49 67 56Q67 62 77 63L111 67Q162 72 162 120Q162 174 106 174H24Q0 174 0 151V148Q0 125 24 125H86Q95 125 95 118Q95 112 85 111L51 107Q0 102 0 54Q0 0 55 0Z" />
</g></g>

    </svg>
    <div class="meter" aria-hidden="true"><span><i></i></span><output>0%</output></div>`;
  customElements.define('nl-loader', class extends HTMLElement {
    static get observedAttributes(){return ['label','progress']}
    constructor(){
      super();
      this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));
    }
    connectedCallback(){
      this.attributeChangedCallback();
    }
    attributeChangedCallback(){
      this.setAttribute('aria-label',this.getAttribute('label') || 'Loading');
      const measured=this.hasAttribute('progress');
      this.setAttribute('role',measured?'progressbar':'status');
      if(!measured){this.removeAttribute('aria-valuenow');return}
      const value=Math.min(100,Math.max(0,Math.floor(Number(this.getAttribute('progress'))||0)));
      this.setAttribute('aria-valuenow',value);
      this.shadowRoot.querySelector('.meter i').style.transform='scaleX('+value/100+')';
      this.shadowRoot.querySelector('output').textContent=value+'%';
    }
    async finish(){
      if(!this.isConnected)return;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const ring=this.shadowRoot.querySelector('.ring');
        const sun=this.shadowRoot.querySelector('.sun');
        const timing={duration:180,easing:'ease-in',fill:'forwards'};
        const collapse=ring.animate([{scale:1,opacity:1},{scale:.32,opacity:0}],timing);
        this.shadowRoot.querySelector('.wordmark').animate([{opacity:1},{opacity:0}],timing);
        sun.animate([{scale:1},{scale:.25,opacity:0}],timing);
        await collapse.finished.catch(()=>{});
      }
      this.remove();
    }
  });
})();
