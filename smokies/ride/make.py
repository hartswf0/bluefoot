from pathlib import Path
for gap in [True,False]:
 title='The Narrow Reach' if gap else 'The Shared Path'
 view='gap' if gap else 'ride'
 scripts=['three','variant','init','population','foliage','forest','bike','chair','dogwalk','stroller','trail']+(['water','road','cantilever','review'] if gap else ['deck','../span/path','../surge/model','../surge/works','../span/scene','../span/seat','link','land','buildings','valley','road','journey','overview','flight'])+['app']
 page=Path('page.in').read_text().replace('TITLE',title).replace('GAPVAL',str(gap).lower()).replace('CROSS','ride.html?station=19758' if gap else 'gap.html').replace('OTHER','Whole route' if gap else 'Walland Gap').replace('SCRIPT',''.join(f'<script defer src="ride/{s}.js"></script>' for s in scripts))
 if not gap:page=page.replace('</select>\n<button id="extra">','<option value="map">Map</option><option value="flight">Flyover</option></select>\n<button id="extra">').replace('ride/../','').replace('gap.html" id="cross">Walland Gap','clear-span.html" id="cross">C.2').replace('C.2 ↗︎','C.2').replace('<nav>', '<nav><button id="traveler" aria-label="Switch to wheelchair">Use chair</button>')
 Path('../'+view+'.html').write_text(page)
