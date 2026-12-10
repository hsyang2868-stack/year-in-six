"""Generate a WOFF2 with every original glyph and variable weight preserved.
The historical filename is kept for the documented font build entry point.
python -m pip install --target tmp/font-tools -r scripts/font-requirements.txt
python scripts/subset-font.py
"""
from pathlib import Path
import json
import sys
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tmp/font-tools'))
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
source=ROOT/'public/assets/NotoSansKR.ttf'
target=ROOT/'public/assets/NotoSansKR.woff2'
font=TTFont(source)
font.flavor='woff2'
font.save(target)
converted=TTFont(target)
original=TTFont(source)
assert original.getBestCmap()==converted.getBestCmap()
assert original['hmtx'].metrics==converted['hmtx'].metrics
assert original['fvar'].compile(original)==converted['fvar'].compile(converted)
for tag in ['glyf','gvar','GSUB','GPOS']:
    assert original[tag].compile(original)==converted[tag].compile(converted),tag
report={'source_bytes':source.stat().st_size,'woff2_bytes':target.stat().st_size,'reduction_percent':round(100*(1-target.stat().st_size/source.stat().st_size),1),'all_original_characters_preserved':len(original.getBestCmap()),'complete_hangul_syllables':all(cp in converted.getBestCmap() for cp in range(0xAC00,0xD7A4)),'metrics_outlines_layout_and_weight_axes_identical':True}
# Load Korean, Latin, combining marks and common symbols first. Rare original
# characters use the lossless full WOFF2 through a disjoint unicode-range.
ranges=[(0,0x4FF),(0x1100,0x11FF),(0x2000,0x27FF),(0x3000,0x303F),(0x3130,0x318F),(0xA960,0xA97F),(0xAC00,0xD7FF),(0xFF00,0xFFEF)]
primary={cp for cp in original.getBestCmap() if any(a<=cp<=b for a,b in ranges)}
options=subset.Options();options.flavor='woff2';options.layout_features=['*'];options.name_IDs=['*'];options.name_legacy=True;options.name_languages=['*'];options.glyph_names=True
small=TTFont(source);subsetter=subset.Subsetter(options=options);subsetter.populate(unicodes=primary);subsetter.subset(small);small.flavor='woff2'
small_path=target.with_name('NotoSansKR-subset.woff2');small.save(small_path)
small=TTFont(small_path);cmap=small.getBestCmap();assert set(cmap)==primary
for cp in primary:assert original['hmtx'].metrics[original.getBestCmap()[cp]]==small['hmtx'].metrics[cmap[cp]]
assert [(a.axisTag,a.minValue,a.defaultValue,a.maxValue) for a in original['fvar'].axes]==[(a.axisTag,a.minValue,a.defaultValue,a.maxValue) for a in small['fvar'].axes]
for weight in [400,700]:
    old_glyphs=original.getGlyphSet(location={'wght':weight});new_glyphs=small.getGlyphSet(location={'wght':weight})
    for cp in primary:
        p1=DecomposingRecordingPen(old_glyphs);p2=DecomposingRecordingPen(new_glyphs)
        old_glyphs[original.getBestCmap()[cp]].draw(p1);new_glyphs[cmap[cp]].draw(p2)
        assert p1.value==p2.value,(hex(cp),weight)
def unicode_ranges(points):
    points=sorted(points);parts=[]
    if not points:return ''
    start=end=points[0]
    for cp in points[1:]+[None]:
        if cp is not None and cp==end+1:end=cp;continue
        parts.append(f'U+{start:X}'+(f'-{end:X}' if start!=end else ''))
        start=end=cp
    return ','.join(parts)
base="@font-face{font-family:'Album Sans';src:url('./assets/%s') format('woff2');font-style:normal;font-weight:100 900;font-display:swap;unicode-range:%s}"
rules=[base%('NotoSansKR-subset.woff2',unicode_ranges(primary)),base%('NotoSansKR.woff2',unicode_ranges(set(original.getBestCmap())-primary))]
(ROOT/'public/font-faces.css').write_text('\n'.join(rules)+'\n',encoding='utf-8')
report.update(primary_bytes=small_path.stat().st_size,primary_reduction_percent=round(100*(1-small_path.stat().st_size/source.stat().st_size),1),primary_characters=len(primary),all_primary_outlines_identical_at_weights_400_and_700=True,all_primary_advances_identical=True,rare_characters_loaded_on_demand=True)
folder=ROOT/'screenshots/review-fixes';folder.mkdir(parents=True,exist_ok=True)
(folder/'font-validation.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,indent=2))
