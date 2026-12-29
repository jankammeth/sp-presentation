import archive from '../../assets/contact-scaling/contact-scaling.json';
import accuracy from '../../assets/accuracy-comparison/accuracy.json';

export const scalingData=archive;
// Archived attainment curves retain all 50 attempts in the denominator.
// The terminal point extends the plateau to the budget, without adding a success.
export const toleranceAttainment=accuracy;
export function attainmentSteps(points:number[][]):number[][]{
  return points.flatMap((point,i)=>i?[[point[0],points[i-1][1]],point]:[point]);
}
export type ScalingKey='dimension'|'fleet'|'tolerance'|'discretization'|'contacts';
export type ScalingPoint={x:number;median:number;q025:number;q25:number;q75:number;q975:number;count:number;attempts:number;accepted:number;median_censored?:boolean;censored?:number;limit_ms?:number};
export const comparisonKeys:ScalingKey[]=['fleet','discretization','tolerance','dimension'];
export const scalingPlots:Record<ScalingKey,{
  points:ScalingPoint[];scpPoints:ScalingPoint[];label:string;note:string;compactNote:string;
  ticks:number[];log?:boolean;reverse?:boolean;reference?:boolean;
}>={
  dimension:{points:archive.plots.dimension.points.filter(row=>row.x<10),scpPoints:archive.plots.dimension.scp_points.filter(row=>row.x<10),label:'Spatial dimension',
    note:'10 robots · matched interaction density',compactNote:'Matched interactions',ticks:[2,3,5]},
  fleet:{points:archive.plots.fleet.points,scpPoints:archive.plots.fleet.scp_points,label:'Fleet size',
    note:'Same 50 instances per size',compactNote:'50 instances per size',ticks:[2,6,10,14,20]},
  tolerance:{points:archive.plots.tolerance.points,scpPoints:archive.plots.tolerance.scp_points,label:'Separation tolerance (% of R)',
    note:'Within tolerance: SCP 48 → 20 → 7 / 50; SCI 50 / 50',compactNote:'SCP: 48 → 20 → 7 / 50 meet target',ticks:[2,.2,.02],log:true,reverse:true},
  discretization:{points:archive.plots.discretization.points,scpPoints:archive.plots.discretization.scp_points,label:'Time intervals',
    note:'SCI needs no time grid · one reference',compactNote:'SCI: no time grid · one reference',ticks:[10,50,200],log:true,reference:true},
  contacts:{points:archive.plots.contacts.points,scpPoints:archive.plots.contacts.scp_points,label:'Number of SCI contacts',
    note:'10 robots · 300 instances',compactNote:'10 robots · 300 instances',ticks:[0,2,4,6,8,10]},
};
export const scalingDescriptions=[
  'SCI and SCP, fleet size from 2 to 20 robots. Logarithmic time axis with medians, interquartile ranges, and central 95 percent ranges. Both methods use the same 50 attempted instances at each even fleet size, with no contact-count filter. Timing quantiles use each method\'s converged runs. Continuous accuracy differs. Discretization appears on the next click.',
  'SCI and SCP, fleet size and discretization. Logarithmic time axes with medians, interquartile ranges, and central 95 percent ranges. Fleet size includes 2 to 20 robots with the same 50 attempted instances per size and no contact-count filter. Timing quantiles use each method\'s converged runs. The dashed SCI grid line and bands repeat one measured distribution. Continuous accuracy differs.',
  'SCI and SCP, separation tolerance. Within tolerance, as a percentage of all 50 instances, is plotted against logarithmic runtime budget in seconds. Solid, dashed and dotted curves represent 2%, 0.2% and 0.02% of R. SCI reaches 100% at every target; SCP plateaus at 96%, 40% and 14%. Unmet targets cause no jump at the 300-second budget. Spatial dimension appears on the next click.',
  'SCI and SCP, separation tolerance and spatial dimension. Tolerance shows the percentage of all 50 instances within each continuous separation tolerance by a runtime budget. Dimension shows d = 2, 3, and 5, with median, interquartile, and central 95 percent timing ranges. Vertical double arrows compare the SCP and SCI median runtimes. Continuous accuracy differs in the dimension study.',
  'Four SCI experiment plots: fleet size, discretization, tolerance, then spatial dimension. The tolerance panel retains the three SCI attainment ECDFs; other panels show medians, interquartile ranges, and central 95 percent ranges. Dimension shows d = 2, 3, and 5. Contacts appears on the next click.',
  'Five SCI experiment plots. Fleet size, discretization, tolerance, then spatial dimension, beside computation time versus contact count. The tolerance panel retains the three SCI attainment ECDFs, each reaching 100% of 50 instances, against logarithmic runtime in seconds. Other panels show medians, interquartile ranges, and central 95 percent ranges on logarithmic axes. Dimension shows d = 2, 3, and 5. Contact plot: 300 instances with 10 robots, grouped by SCI contact count. The dashed grid line is one measured reference.',
];
