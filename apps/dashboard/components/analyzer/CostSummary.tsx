import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { TokenStats } from '@/lib/tokenStore';
import { DollarSign, Zap, Clock, TrendingUp } from 'lucide-react';

interface CostSummaryProps {
  stats: TokenStats | null;
  loading: boolean;
}

export function CostSummary({ stats, loading }: CostSummaryProps) {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <GlassCard key={i}>
            <div className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-white/10 rounded mb-2"></div>
                <div className="h-8 bg-white/10 rounded mb-2"></div>
                <div className="h-3 bg-white/5 rounded"></div>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: 'Total System Cost',
      value: `$${stats.system.totalCost.toFixed(2)}`,
      subtitle: `${stats.system.totalTokens.toLocaleString()} tokens`,
      icon: DollarSign,
      color: 'purple',
      glow: 'shadow-purple-500/20'
    },
    {
      title: 'Total Tokens',
      value: stats.system.totalTokens.toLocaleString(),
      subtitle: `${stats.system.totalCalls} API calls`,
      icon: Zap,
      color: 'cyan',
      glow: 'shadow-cyan-500/20'
    },
    {
      title: 'Cost Today',
      value: `$${stats.today.cost.toFixed(2)}`,
      subtitle: `${stats.today.tokens.toLocaleString()} tokens`,
      icon: TrendingUp,
      color: 'yellow',
      glow: 'shadow-yellow-500/20'
    },
    {
      title: 'Cost Last Hour',
      value: `$${stats.lastHour.cost.toFixed(2)}`,
      subtitle: `${stats.lastHour.tokens.toLocaleString()} tokens`,
      icon: Clock,
      color: 'green',
      glow: 'shadow-green-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <GlassCard className={`hover:shadow-lg transition-shadow duration-300 ${card.glow}`}>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-${card.color}-500/10`}>
                    <Icon className={`w-6 h-6 text-${card.color}-400`} />
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-slate-400">
                    {card.title}
                  </h3>
                  <div className={`text-2xl font-bold text-${card.color}-300`}>
                    {card.value}
                  </div>
                  <p className="text-xs text-slate-500">
                    {card.subtitle}
                  </p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        );
      })}
    </div>
  );
}
