// Inlined with the same evaluator as the CLI. All viewer input stays in this tab.
let zh = location.hash === "#zh", active = "trap", green = false;
const el = id => document.getElementById(id);
const t = (english, chinese) => zh ? chinese : english;
const put = (id, copy) => { el(id).textContent = copy; };
const pad = n => String(n).padStart(2, "0");
function tag(name, text, cls) {
  const n = document.createElement(name);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function choose(holder, list, current, select) {
  const buttons = list.map(([id, text, number]) => {
    const button = tag("button", text);
    if (number) button.prepend(tag("span", number));
    button.setAttribute("aria-pressed", String(id === current));
    button.onclick = () => {
      select(id);
      el(holder).children[buttons.indexOf(button)].focus({preventScroll: true});
    };
    return button;
  });
  el(holder).replaceChildren(...buttons);
}

function copyFor(id) {
  return {
    trap: [
      t("Broken relay", "传话断了"), t("Two messages. No way through.", "两次传话，没一次传通。"),
      t("Ari tells Bea on green. Bea tells Cal on amber. One lamp stays the same color for the whole take. Toggle it below. Can Cal ever hear the tip?",
        "绿灯时阿梨告诉贝贝，黄灯时贝贝转告小柯。同一次拍摄中灯色固定。试试下面两种灯，小柯哪一次能听到？")],
    trailer: [
      t("Earlier insert", "提前特写"), t("We know. Cal still doesn't.", "观众看懂了，小柯还蒙在鼓里。"),
      t("Move the close-up in front of the line. We see the ring, but the two messages still require different lamps. An insert cannot tell Cal.",
        "特写提前，观众先看见了戒指。前后两次传话仍然需要不同灯色，补给观众的镜头传不到小柯耳朵里。")],
    headset: [
      t("Green only", "只改绿灯"), t("Ask which light was on.", "只需问场记一件事。"),
      t("Record both messages on green. The warning is grounded in one setting only. The supervisor can check the lamp color, or the writer can cover amber as well.",
        "把两次传话都改在绿灯下。小柯这句台词只有在绿灯时成立。可以请场记确认灯色，或者给黄灯再补一场。")],
    backup: [
      t("Hidden slate", "暗递提示"), t("Cal knows. We get a surprise.", "小柯知道，观众还猜不着。"),
      t("Keep green for the headset. On amber, Ari holds up a private slate for Cal. Keep both routes out of view. Reveal the ring after the warning.",
        "绿灯用耳机传话，黄灯让阿梨给小柯亮一张提示板。观众听不见耳机，也看不见板上的字。等小柯喊停，再揭晓戒指的位置。")],
    open: [
      t("Suspense", "提前亮底"), t("Now we worry about the pour.", "现在，观众开始盯着壶嘴。"),
      t("Both routes to Cal still work in their own settings. Show the ring first and viewers can worry that the waiter will knock it away. Same line, different tension.",
        "保留两种灯色下的传话安排，把戒指提前亮给观众。观众现在担心服务员一抬杯子，就会把戒指扫进地板缝。")],
    split: [
      t("Split takes", "错拼两条"), t("Two maybes, never together.", "两条都可能，偏偏凑不到一起。"),
      t("Only amber gets the insert. Only green gets the headset. Somewhere in the footage Cal knows, and somewhere viewers know. Counting across both takes shows they never coincide.",
        "黄灯版有特写，绿灯版有耳机。说小柯可能知道、观众也可能知道都对。要找到两边同时知道的那一条，却一条也没有。")]
  }[id];
}

const who = p => zh ? ({Ari:"阿梨", Bea:"贝贝", Cal:"小柯"})[p] : p;
function beat(container, rank, text, cls) {
  const row = tag("div", "", "beat " + cls);
  row.append(tag("i", pad(rank)), tag("span", text));
  el(container).append(row);
}
function clocks(sheet, world) {
  const {line, cues} = sheet;
  const says = who("Cal") + t(" · “Stop!”", "喊停");
  const reason = Object.fromEntries(world.trace.map(r => [r.id, r.reason]));
  const s = !!world.speakerPath, a = !!world.reveal;
  put("aLabel", t("Story beats · Cal", "故事时间 · 小柯"));
  put("bLabel", t("Screen order · Us", "剪辑顺序 · 观众"));
  el("aLabel").append(tag("span", s ? t("Knows", "有来源") : t("Missing link", "缺来源"), "state " + (s?"yes":"missing")));
  el("bLabel").append(tag("span", a ? t("Seen", "已看到") : t("Hidden", "未揭晓"), "state"));
  el("aRail").replaceChildren();
  el("bRail").replaceChildren();
  for (const c of [...cues, line].sort((i, j) => i.at - j.at)) {
    if (c === line) { beat("aRail", c.at, says, "say"); continue; }
    const action = c.from ? who(c.from) + " → " + who(c.to) + (c.id === "slate" ? t(" by slate", " · 提示板") : "")
      : c.to ? t("Ari spots the ring", "阿梨看到戒指") : t("Audience insert", "观众特写");
    const status = reason[c.id];
    const tail = {
      before: "", late: t(" · too late", " · 晚了"), inactive: t(" · off", " · 没发生"),
      unfounded: t(" · Bea has no source", " · 贝贝还不知道")
    }[status];
    beat("aRail", c.at, action + tail,
      status === "unfounded" ? "flag" : status === "before" ? "" : "muted");
  }
  for (const c of [...cues.filter(c => c.cut && reason[c.id] === "before"), line].sort((i,j) => i.cut - j.cut)) {
    beat("bRail", c.cut, c === line ? says : t("Close-up under the blue cup", "蓝杯底下的戒指特写"),
      c === line ? "say" : c.cut > line.cut ? "muted" : "");
  }
  const paths = {
    "lift,slate": t("Ari shows Cal the slate.", "阿梨直接把提示板亮给小柯。"),
    "lift,whisper,relay": t("Ari tells Bea, who relays it to Cal.", "阿梨先告诉贝贝，贝贝再转告小柯。")
  };
  const result = s ? paths[world.speakerPath.join(",")] :
    reason.relay === "unfounded" ? t("Bea cannot pass on a fact she never got.", "贝贝没有收到消息，没法转告小柯。") :
    reason.whisper === "before" ? t("The tip stops at Bea.", "消息停在贝贝这里。") :
    t("Nobody tells Cal until backstage.", "直到散场，小柯才收到消息。");
  put("hint", t("This take  /  ", "这一条　") + result + " " +
    (a ? t("We see the ring before the line.", "观众在台词前看见了戒指。") :
      t("We do not see the ring before the line.", "观众在台词前没看到戒指。")));
}

function render() {
  document.documentElement.lang = zh ? "zh-Hans" : "en";
  put("lang", t("中文", "EN"));
  el("lang").lang = zh ? "en" : "zh-Hans";
  put("sub", t("Script continuity desk", "短剧场记台"));
  put("act", t("The Last Pour  /  One line, six cuts", "倒茶之前　/　一句台词，六种剪法"));
  put("headline", t("“Stop. Her ring is under the blue cup.”", "“别倒！她的戒指在蓝杯底下。”"));
  put("brief", t("Cal stops a waiter. How could he know? Choose a cut and check what Cal and the audience know just before the line.",
    "小柯拦下了服务员。他怎么会知道？换一种剪法，分别看看开口之前，角色和观众各知道多少。"));
  choose("edits", cuts.map((id, i) => [id, copyFor(id)[0], pad(i+1)]), active, id => {active = id; render();});
  put("current", t("Cut ", "剪法 ") + pad(cuts.indexOf(active)+1) + "   /   " + t("06", "共 06"));
  const [,headline, text] = copyFor(active);
  put("outcome", headline);
  put("why", text);
  const sheet = edit(base, active), result = check(sheet);
  const terms = {
    gap:t("Gap","缺来源"), open:t("Check the take","待确认"), grounded:t("Grounded","均有来源"),
    held:t("Held","未提前揭晓"), variable:t("Varies","随版本而变"), early:t("Early","均提前揭晓")
  };
  el("badges").replaceChildren(
    tag("span", who("Cal")+" · "+terms[result.speaker], result.speaker),
    tag("span", t("Us","观众")+" · "+terms[result.audience], result.audience)
  );
  put("toggleText", t("Select one take. The lamp never changes during it.", "选择一条拍摄记录，灯色全程不变。"));
  choose("light", [[false,t("Amber","黄灯")],[true,t("Green","绿灯")]], green, on => {green=on; render();});
  clocks(sheet, result.worlds[Number(green)]);
  put("bothTitle",t("Across both takes", "合看两条拍摄记录"));
  put("takeNote",t("Counts before Cal speaks. Neither odds nor scores.", "只算开口前的情况。数字是条数，不代表概率。"));
  const labels = [t("Both","都知道"),t("Cal only","仅小柯"),t("Us only","仅观众"),t("Neither","都不知道")];
  el("tallies").replaceChildren(...Object.values(result.counts).map((n,i) => {
    const cell = tag("div", labels[i], n ? "hit" : "");
    cell.prepend(tag("b", String(n)));
    return cell;
  }));
  const proof = receipts[active];
  put("moreTitle", t("Which card did the agent read?", "程序查到的是哪一版？"));
  put("learn",t("This is a snapshot from the local Knolo run. The kit replays the receipt, checks which scene came back and evaluates the cues. See npm test for a fresh replay.",
    "这里展示本地 Knolo 运行记录。工具会重放查询、核对场次版本，再按事件顺序计算。运行 npm test 可独立重验。"));
  const list = el("records");
  list.replaceChildren();
  for (const [k, v] of [
    [t("Edition","版本"), active], [t("Search","查询"), proof.query],
    [t("Receipt","回执"),proof.verify.receiptId], [t("Source","来源"),"cards/" + active + "/SKILL.md"],
    ["Object", proof.objectId], ["Image SHA-256", proof.verify.byteSha256],
    ["State root", proof.verify.stateRoot], ["Bundle", proof.cite.bundleSha256]
  ]) list.append(tag("dt",k),tag("dd",v));
  put("lineage", t("The receipt checks retrieval. Speaker paths are the evaluator's interpretation of authored cues. No media or real events are authenticated.",
    "回执只核对检索。传话路径由程序根据标注推算，不证明现实中发生过什么。"));
  put("customTitle",t("Try a cue sheet of your own", "试验自己的场记表"));
  put("fields",t("Each at is a unique story beat. A cut marks a visible clue in the final edit. Use to for a witness, from for an informed source and when for a switch or its negation (!green). Omit cut for a hidden message. The checker does not read prose.",
    "at 是唯一故事时序，cut 是镜头揭示线索的顺序。不填 cut 表示观众看不见。to 为知情者，from 指传话来源。when 可填开关名，也可在前面加 ! 取反。仅检查结构化标注，不会自动读懂自然语言。"));
  put("jsonLabel",t("Scratchpad · JSON", "试验区 · JSON"));
  put("load",t("Use selected cut","载入当前剪法"));
  put("run",t("Check my sheet","检查标注"));
  put("privacy",t("Offline · No uploads · Synthetic scene","离线使用 · 不上传 · 虚构示例"));
  el("load").onclick = () => { el("editor").value = JSON.stringify(sheet, null, 2); put("review", ""); };
}
el("lang").onclick = () => { zh = !zh; render(); };
el("run").onclick = () => {
  try {
    const sheet = JSON.parse(el("editor").value);
    put("review", JSON.stringify(check(sheet), null, 2));
  } catch (e) {
    put("review", t("Check this sheet · ", "检查输入 · ") + (e instanceof SyntaxError ? "Invalid JSON" : e.message));
  }
};
render();
el("load").click();
