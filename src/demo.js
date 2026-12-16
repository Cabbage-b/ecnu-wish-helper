function demoSet() {
  const t=Date.now();
  return [
    ['羽毛球','周老师','PE102.03',126,30,5,40,[67,72,81,92,96,100,108,112,118,123,126]],
    ['电影鉴赏','陈老师','GE204.01',182,100,4,30,[152,160,168,179,183,185,185,186,184,183,182]],
    ['大学生心理学','王老师','PS116.02',104,100,4,15,[73,79,82,84,86,89,90,93,97,101,104]],
    ['人工智能导论','林老师','CS105.01',93,100,3,10,[78,80,84,86,87,89,91,92,92,93,93]],
    ['海洋科学概论','赵老师','GE126.02',63,100,3,5,[51,53,55,54,57,59,61,62,62,63,63]]
  ].map(([name,teacher,code,count,capacity,priority,bid,series],i)=>({
    ...newCourse(),id:'sample'+i,name,teacher,code,count,capacity,priority,bid,included:true,updated:t,
    selected:true,when:'周'+'一二三四五'[i]+' 第3-4节 1-16周 · 第一教学楼 201',min:0,impact:['essential','important','normal','normal','optional'][i],
    history:series.map((n,k)=>[t-[180,150,120,105,90,75,60,45,25,10,0][k]*MINUTE,n,capacity])
  }));
}
function demoGroups(course){
  if(course.id!=='sample3')return null;
  const split=(total,a,b)=>{
    const first=Math.floor(total*a),second=Math.floor(total*b);
    return [first,second,total-first-second];
  };
  const counts=split(course.count,.31,.25), seats=split(course.capacity,1/3,1/3);
  return {groups:['林老师 · 周二 6–8 节 · 实验室 201','王老师 · 周三 6–8 节 · 实验室 202',
    '李老师 · 周五 6–8 节 · 实验室 203'].map((when,i)=>({
      no:i+1,when,count:counts[i],capacity:seats[i],mine:course.selected&&i===2
    }))};
}
function demoComparison(course){
  const when=course.when||'周一 第3-4节 1-16周 · 第一教学楼 201';
  const now=Date.now();
  const base={...course,...demoGroups(course),when,schedule:scheduleOf({when}),fresh:true,observed:now};
  const n=course.capacity;
  const mock=[
    ['许老师',Math.floor(.8*n),n,when.replace('201','305')],
    ['方老师、吴老师',Math.round(1.2*n),n,when.replace('201','208')],
    ['杨老师',18,n,when.replace('3-4','5-6')],
    ['金老师',23,n,when.replace('1-16','1-8')],
    ['孙老师',16,n,when.replace('1-16周','')]
  ].map(([teacher,count,capacity,time],i)=>({name:course.name,code:course.code.split('.')[0]+'.0'+(4+i),
    teacher,count,capacity,when:time,schedule:scheduleOf({when:time}),fresh:true,observed:now,
    history:[60,30,10,0].map((m,j)=>[now-m*MINUTE,Math.max(0,count-[i?7:1,i?4:0,i?2:0,0][j]),capacity])}));
  return {...compareSections(base,mock),sections:mock,time:now};
}
