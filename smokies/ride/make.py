from pathlib import Path
for gap in [True,False]:
 title='The Narrow Reach' if gap else 'The Shared Path'
 view='gap' if gap else 'ride'
 scripts=['three','variant','init','population','foliage','forest','bike','chair','dogwalk','stroller','trail']+(['water','road','cantilever','review'] if gap else ['deck','land'])+['app']
 page=Path('page.in').read_text().replace('TITLE',title).replace('GAPVAL',str(gap).lower()).replace('CROSS','ride.html?station=19758' if gap else 'gap.html').replace('OTHER','Whole route' if gap else 'Walland Gap').replace('SCRIPT',''.join(f'<script defer src="ride/{s}.js"></script>' for s in scripts))
 Path('../'+view+'.html').write_text(page)
