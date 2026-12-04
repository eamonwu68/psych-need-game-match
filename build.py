# -*- coding: utf-8 -*-
"""
构建脚本（72 题单版本）：
1. 读取 data/questions.json 与 data/games.json
2. 生成 src/data.js
3. 生成多文件维护版（多文件版/）
4. 生成单文件离线版（心理匮乏游戏匹配.html）
5. 生成 GitHub Pages 入口 index.html（与单文件版相同）
6. 导出 游戏评分表.csv 与 题库.csv
"""
import csv
import datetime
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
SRC = os.path.join(ROOT, "src")
DIST = os.path.join(ROOT, "多文件版")


def load_json(name):
    with open(os.path.join(DATA, name), "r", encoding="utf-8") as f:
        return json.load(f)


def validate(questions, games):
    errors = []
    items = questions["items"]
    dims = [d["id"] for d in questions["dimensions"]]
    if dims != [f"D{i}" for i in range(1, 10)]:
        errors.append(f"维度顺序异常：{dims}")
    if len(items) != 72:
        errors.append(f"题目数量应为 72，实际 {len(items)}")
    if [it["id"] for it in items] != [f"q{i:02d}" for i in range(1, 73)]:
        errors.append("题目 id 不是 q01–q72 连续序列")
    for it in items:
        if it["dim"] not in dims:
            errors.append(f"{it['id']} 维度不存在：{it['dim']}")
        if it["type"] not in ("G", "W"):
            errors.append(f"{it['id']} 类型异常：{it['type']}")
    for d in questions["dimensions"]:
        sec = [it for it in items if it["dim"] == d["id"]]
        gs = [it for it in sec if it["type"] == "G"]
        ws = [it for it in sec if it["type"] == "W"]
        if d["id"] in ("D8", "D9"):
            if len(gs) != 8 or ws:
                errors.append(f"{d['id']} 应为 8 道 G、0 道 W")
            if sum(1 for it in gs if it["reverse"]) != 4:
                errors.append(f"{d['id']} 反向题不是 4 道")
        else:
            if len(gs) != 4 or len(ws) != 4:
                errors.append(f"{d['id']} 应为 4 道 G、4 道 W")
            if sum(1 for it in gs if it["reverse"]) != 2 or sum(1 for it in ws if it["reverse"]) != 2:
                errors.append(f"{d['id']} 正反向题不是各 2 道")

    if len(games) < 1:
        errors.append("游戏库不能为空")
    gids = [g["id"] for g in games]
    gnums = []
    for gid in gids:
        if not (isinstance(gid, str) and len(gid) == 4 and gid[0] == "g" and gid[1:].isdigit()):
            errors.append(f"游戏 id 格式不对：{gid}")
            continue
        n = int(gid[1:])
        if n < 1 or n > 999:
            errors.append(f"游戏 id 超出 g001–g999：{gid}")
        gnums.append(n)
    if len(set(gids)) != len(gids):
        errors.append("存在重复游戏 id")
    if gnums != sorted(gnums):
        errors.append("游戏 id 应按从小到大排列")
    names = [g["name"] for g in games]
    if len(set(names)) != len(names):
        errors.append("存在重名游戏")
    for g in games:
        if len(g.get("g", [])) != 9:
            errors.append(f"{g['id']} 不是 9 维评分")
        elif any((not isinstance(x, (int, float))) or x < 0 or x > 10 for x in g["g"]):
            errors.append(f"{g['id']} 评分超出 0–10")
        if not (0 <= g.get("load", 0) <= 10):
            errors.append(f"{g['id']} load 超出 0–10")
        if not (1 <= g.get("difficulty", 0) <= 5):
            errors.append(f"{g['id']} difficulty 超出 1–5")
    return errors


def write_data_js(questions, games):
    payload = {
        "version": "4.0",
        "generated": datetime.date.today().isoformat(),
        "mode": "standard",
        "modeLabel": "标准版",
        "minutes": "8–10 分钟",
        "gPerDim": 4,
        "wPerDim": 4,
        "questions": questions,
        "games": games,
    }
    text = "window.APP_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(os.path.join(SRC, "data.js"), "w", encoding="utf-8") as f:
        f.write(text)
    return text


def build_multifile(html, data_js):
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST, exist_ok=True)
    with open(os.path.join(DIST, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)
    with open(os.path.join(DIST, "data.js"), "w", encoding="utf-8") as f:
        f.write(data_js)
    for name in ("styles.css", "app.js"):
        with open(os.path.join(SRC, name), "r", encoding="utf-8") as f:
            content = f.read()
        with open(os.path.join(DIST, name), "w", encoding="utf-8") as f:
            f.write(content)
    return DIST


def build_singlefile(html, css, data_js, app_js):
    html = html.replace(
        '<link rel="stylesheet" href="styles.css">',
        "<style>\n" + css + "\n</style>",
    )
    html = html.replace(
        '<script src="data.js"></script>\n  <script src="app.js"></script>',
        "<script>\n" + data_js + "\n</script>\n  <script>\n" + app_js + "\n</script>",
    )
    header = f"<!-- 心理需求 × 游戏匹配 · 单文件离线版 · 生成于 {datetime.date.today().isoformat()} -->\n"
    out = os.path.join(ROOT, "心理需求游戏匹配.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(header + html)
    return out


def export_games_csv(games):
    path = os.path.join(ROOT, "游戏评分表.csv")
    headers = [
        "编号", "游戏名", "英文名", "年份", "平台", "模式", "类型",
        "胜任", "自主", "归属", "意义", "身份", "秩序", "新奇", "沉浸", "社交强制",
        "情绪负担", "难度", "单局时长", "总时长", "基调", "口碑", "置信度",
        "一句话介绍", "内容警告",
    ]
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(headers)
        for g in games:
            w.writerow([
                g["id"], g["name"], g["en"], g["year"],
                "|".join(g.get("platforms", [])),
                "|".join(g.get("modes", [])),
                "|".join(g.get("genres", [])),
                *g["g"],
                g["load"], g["difficulty"], g["session"], g["length"],
                "|".join(g.get("tone", [])), g["reception"], g["confidence"],
                g["tagline"], "|".join(g.get("warn", [])),
            ])
    return path


def export_questions_csv(questions):
    path = os.path.join(ROOT, "题库.csv")
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["编号", "维度", "类型", "反向计分", "题目"])
        for it in questions["items"]:
            w.writerow([
                it["id"], it["dim"], it["type"],
                "是" if it["reverse"] else "否",
                it["text"],
            ])
    return path


def main():
    questions = load_json("questions.json")
    games = load_json("games.json")
    errors = validate(questions, games)
    if errors:
        print("数据校验失败：")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    data_js = write_data_js(questions, games)
    with open(os.path.join(SRC, "index.html"), "r", encoding="utf-8") as f:
        html = f.read()
    with open(os.path.join(SRC, "styles.css"), "r", encoding="utf-8") as f:
        css = f.read()
    with open(os.path.join(SRC, "app.js"), "r", encoding="utf-8") as f:
        app_js = f.read()

    dist = build_multifile(html, data_js)
    single = build_singlefile(html, css, data_js, app_js)

    # GitHub Pages 根入口：与单文件版相同，打开即用。
    shutil.copyfile(single, os.path.join(ROOT, "index.html"))

    # 清理旧的双版本产物，避免仓库里出现 100 题版。
    for old in ("心理匮乏游戏匹配-快速版.html", "心理匮乏游戏匹配-完整版.html", "心理匮乏游戏匹配.html", os.path.join(SRC, "data_full.js")):
        if os.path.exists(old):
            os.remove(old)

    csv_games = export_games_csv(games)
    csv_questions = export_questions_csv(questions)

    print(f"校验通过：72 题 / {len(games)} 款游戏")
    print("单文件版：", single, f"({os.path.getsize(single)/1024:.1f} KB)")
    print("Pages 入口：", os.path.join(ROOT, "index.html"))
    print("多文件版：", dist)
    print("游戏评分表：", csv_games)
    print("题库：", csv_questions)


if __name__ == "__main__":
    main()
