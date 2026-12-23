// Real-time 3D arena combat engine: movement physics, melee strikes, i-frame dodging, blocking, taunts, and AI

import { TAUNTS } from './data.js';
import { sound } from './audio.js';
import { computeDerivedStats } from './gladiator.js';

const ARENA_RADIUS = 11.8;

export class CombatEngine {
  constructor(playerGlad, enemyGlad, matchInfo, initialCrowdFavor = 50) {
    this.player = playerGlad;
    this.enemy = enemyGlad;
    this.matchInfo = matchInfo;

    this.player.stamina = this.player.maxStamina;
    this.enemy.stamina = this.enemy.maxStamina;

    this.elapsed = 0;
    this.crowdHype = Math.max(20, Math.min(100, initialCrowdFavor));
    this.autoMode = false;
    this.isFinished = false;
    this.winner = null;

    // Real-time 3D fighter bodies and cooldown state
    this.fighters = {
      player: this.createFighterBody(-4.2, 0, 0),
      enemy: this.createFighterBody(4.2, 0, Math.PI)
    };

    // Live keyboard and mouse input state
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      block: false,
      aimX: 4.2,
      aimZ: 0,
      hasAim: false
    };

    this.logs = [
      {
        text: `⚔️ ${playerGlad.name} "${playerGlad.epithet}" vs ${enemyGlad.name} "${enemyGlad.epithet}"!`,
        type: 'good'
      },
      {
        text: 'Move with WASD, Left Click quick strike, Right Click heavy blow, Space dodge, Shift block!',
        type: 'funny'
      }
    ];

    this.fxEvents = [];
  }

  createFighterBody(x, z, yaw) {
    return {
      x,
      z,
      vx: 0,
      vz: 0,
      yaw,
      isBlocking: false,
      tauntBuff: false,
      attackCd: 0,
      windupTimer: 0,
      pendingAttack: null, // 'quick' | 'heavy'
      dodgeTimer: 0,
      dodgeCd: 0,
      tauntCd: 0,
      aiThinkTimer: 0.4,
      aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
      moveSpeedVisual: 0
    };
  }

  getDistance() {
    const p = this.fighters.player;
    const e = this.fighters.enemy;
    return Math.hypot(e.x - p.x, e.z - p.z);
  }

  pushFx(fx) {
    this.fxEvents.push(fx);
  }

  log(text, type = 'normal') {
    const sec = Math.floor(this.elapsed);
    this.logs.unshift({ text: `[${sec}s] ${text}`, type });
    if (this.logs.length > 40) {
      this.logs.pop();
    }
  }

  getActor(side) {
    return side === 'player' ? this.player : this.enemy;
  }

  getOpponent(side) {
    return side === 'player' ? this.enemy : this.player;
  }

  triggerAttack(side, kind = 'quick') {
    if (this.isFinished) return false;
    const actor = this.getActor(side);
    const body = this.fighters[side];
    if (body.attackCd > 0 || body.windupTimer > 0 || body.dodgeTimer > 0) return false;

    const stats = computeDerivedStats(actor);
    const isHeavy = kind === 'heavy';
    const stamCost = (isHeavy ? 22 : 10) + stats.weaponStam;

    if (actor.stamina < stamCost) {
      if (side === 'player') {
        this.pushFx({ type: 'popup', side: 'player', text: 'NO STAMINA!', color: '#f2b749' });
      }
      return false;
    }

    actor.stamina = Math.max(0, actor.stamina - stamCost);
    body.isBlocking = false;
    body.pendingAttack = kind;
    body.windupTimer = isHeavy ? 0.34 : 0.14;
    body.attackCd = isHeavy ? 0.85 : 0.42;

    if (isHeavy) {
      this.pushFx({ type: 'windup', side });
    }
    return true;
  }

  triggerDodge(side, dirX = 0, dirZ = 0) {
    if (this.isFinished) return false;
    const actor = this.getActor(side);
    const body = this.fighters[side];
    if (body.dodgeCd > 0 || body.dodgeTimer > 0) return false;

    if (actor.stamina < 16) {
      if (side === 'player') {
        this.pushFx({ type: 'popup', side: 'player', text: 'TOO TIRED!', color: '#f2b749' });
      }
      return false;
    }

    actor.stamina = Math.max(0, actor.stamina - 16);
    body.dodgeTimer = 0.28;
    body.dodgeCd = 0.95;
    body.windupTimer = 0;
    body.pendingAttack = null;

    let dx = dirX;
    let dz = dirZ;
    if (Math.hypot(dx, dz) < 0.1) {
      dx = Math.cos(body.yaw);
      dz = -Math.sin(body.yaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    body.vx = (dx / len) * 14.5;
    body.vz = (dz / len) * 14.5;

    sound.miss();
    this.pushFx({ type: 'step', side });
    this.pushFx({ type: 'popup', side, text: 'DODGE!', color: '#96e6ad' });
    return true;
  }

  triggerTaunt(side) {
    if (this.isFinished) return false;
    const actor = this.getActor(side);
    const target = this.getOpponent(side);
    const body = this.fighters[side];
    if (body.tauntCd > 0 || actor.stamina < 8) return false;

    const stats = computeDerivedStats(actor);
    actor.stamina = Math.max(0, actor.stamina - 8);
    body.tauntCd = 4.2;
    body.tauntBuff = true;

    const quote = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
    const hypeGain = 7 + Math.floor(stats.effCha * 0.8);
    this.crowdHype = Math.min(100, this.crowdHype + hypeGain);
    target.morale = Math.max(0, target.morale - (6 + Math.floor(stats.effCha * 0.5)));

    sound.taunt();
    this.pushFx({ type: 'taunt', side, quote });
    this.log(`${actor.name} roared: "${quote}" (+${hypeGain} Hype!)`, 'funny');
    return true;
  }

  surrender() {
    if (this.isFinished) return;
    this.isFinished = true;
    this.winner = 'enemy';
    this.log(`${this.player.name} lowered their weapon and begged for mercy!`, 'bad');
    sound.defeat();
  }

  resolveStrike(side, kind) {
    const actor = this.getActor(side);
    const target = this.getOpponent(side);
    const body = this.fighters[side];
    const oppSide = side === 'player' ? 'enemy' : 'player';
    const oppBody = this.fighters[oppSide];

    const actorStats = computeDerivedStats(actor);
    const targetStats = computeDerivedStats(target);
    const isHeavy = kind === 'heavy';

    this.pushFx({ type: 'attack', side, heavy: isHeavy });

    // 3D melee reach check
    const dx = oppBody.x - body.x;
    const dz = oppBody.z - body.z;
    const dist = Math.hypot(dx, dz);
    const reach = actorStats.weaponRange === 3 ? 3.5 : 2.6;

    if (dist > reach) {
      sound.miss();
      return;
    }

    // Active dodge invulnerability frames (i-frames)
    if (oppBody.dodgeTimer > 0) {
      sound.miss();
      this.pushFx({ type: 'popup', side: oppSide, text: 'EVADED!', color: '#96e6ad' });
      return;
    }

    // Passive agility-based glance evasion
    if (Math.random() < targetStats.dodgeChance * 0.35) {
      sound.miss();
      this.pushFx({ type: 'popup', side: oppSide, text: 'MISS!', color: '#bcae99' });
      return;
    }

    let rawDmg = actorStats.baseDamage * (isHeavy ? 1.55 : 1.0) * (0.88 + Math.random() * 0.24);
    if (body.tauntBuff) {
      rawDmg *= 1.25;
      body.tauntBuff = false;
    }

    const isCrit = Math.random() < actorStats.critChance;
    if (isCrit) rawDmg *= 1.5;

    if (oppBody.isBlocking) {
      rawDmg *= isHeavy ? 0.55 : 0.35;
      sound.block();
      this.pushFx({ type: 'popup', side: oppSide, text: 'BLOCKED!', color: '#7db4e0' });
    } else if (isHeavy) {
      sound.heavyHit();
    } else {
      sound.hit();
    }

    const dmg = Math.max(2, Math.round(rawDmg));
    let armorDmg = 0;
    let hpDmg = 0;

    if (target.armor > 0) {
      const absorb = isHeavy
        ? Math.min(target.armor, Math.ceil(dmg * 0.85))
        : Math.min(target.armor, Math.ceil(dmg * 0.6));
      target.armor -= absorb;
      armorDmg = absorb;
      hpDmg = Math.max(1, dmg - absorb);
    } else {
      hpDmg = dmg;
    }

    target.hp = Math.max(0, target.hp - hpDmg);
    this.crowdHype = Math.min(100, this.crowdHype + (isCrit ? 9 : isHeavy ? 5 : 2));

    // Apply physical knockback impulse
    const len = dist || 1;
    const kb = isHeavy ? 3.2 : 1.5;
    oppBody.vx += (dx / len) * kb;
    oppBody.vz += (dz / len) * kb;

    this.pushFx({ type: 'hit', side: oppSide, dmg: hpDmg, armorDmg, crit: isCrit });

    const critTxt = isCrit ? '💥 CRITICAL! ' : '';
    const armTxt = armorDmg > 0 ? ` (${armorDmg} Armor)` : '';
    this.log(
      `${critTxt}${actor.name} landed a ${isHeavy ? 'heavy blow' : 'strike'}: ${hpDmg} HP${armTxt}`,
      side === 'player' ? 'good' : 'bad'
    );

    if (this.enemy.hp <= 0) {
      this.isFinished = true;
      this.winner = 'player';
      this.log(`🏆 ${this.enemy.name} collapsed onto the arena sands!`, 'good');
      sound.victory();
    } else if (this.player.hp <= 0) {
      this.isFinished = true;
      this.winner = 'enemy';
      this.log(`💀 ${this.player.name} fell in the arena!`, 'bad');
      sound.defeat();
    }
  }

  update(dt) {
    if (this.isFinished) return;
    this.elapsed += dt;

    this.updateFighter('player', dt);
    this.updateFighter('enemy', dt);

    // Prevent fighter capsules from overlapping
    const p = this.fighters.player;
    const e = this.fighters.enemy;
    const dx = e.x - p.x;
    const dz = e.z - p.z;
    const dist = Math.hypot(dx, dz);
    const minDist = 1.25;
    if (dist > 0.001 && dist < minDist) {
      const push = (minDist - dist) * 0.5;
      const nx = dx / dist;
      const nz = dz / dist;
      p.x -= nx * push;
      p.z -= nz * push;
      e.x += nx * push;
      e.z += nz * push;
    }

    // Clamp both fighters inside the circular arena boundary
    for (const side of ['player', 'enemy']) {
      const b = this.fighters[side];
      const r = Math.hypot(b.x, b.z);
      if (r > ARENA_RADIUS) {
        b.x = (b.x / r) * ARENA_RADIUS;
        b.z = (b.z / r) * ARENA_RADIUS;
      }
    }
  }

  updateFighter(side, dt) {
    const actor = this.getActor(side);
    const body = this.fighters[side];
    const oppSide = side === 'player' ? 'enemy' : 'player';
    const oppBody = this.fighters[oppSide];
    const stats = computeDerivedStats(actor);

    // Tick down action cooldowns
    body.attackCd = Math.max(0, body.attackCd - dt);
    body.dodgeCd = Math.max(0, body.dodgeCd - dt);
    body.tauntCd = Math.max(0, body.tauntCd - dt);
    body.dodgeTimer = Math.max(0, body.dodgeTimer - dt);

    // Resolve queued strike once windup completes
    if (body.windupTimer > 0) {
      body.windupTimer -= dt;
      if (body.windupTimer <= 0 && body.pendingAttack) {
        const kind = body.pendingAttack;
        body.pendingAttack = null;
        this.resolveStrike(side, kind);
      }
    }

    // Continuous stamina regeneration
    const regenRate = body.isBlocking ? 6 : 15;
    actor.stamina = Math.min(actor.maxStamina, actor.stamina + regenRate * dt);

    const maxSpeed = 4.6 + Math.min(2.4, stats.effAgi * 0.14);
    let moveX = 0;
    let moveZ = 0;

    if (side === 'player' && !this.autoMode) {
      if (this.input.up) moveZ -= 1;
      if (this.input.down) moveZ += 1;
      if (this.input.left) moveX -= 1;
      if (this.input.right) moveX += 1;
      body.isBlocking = this.input.block && body.windupTimer <= 0 && body.dodgeTimer <= 0;

      // Orient toward cursor aim point or opponent
      if (this.input.hasAim) {
        body.yaw = Math.atan2(-(this.input.aimZ - body.z), this.input.aimX - body.x);
      } else {
        body.yaw = Math.atan2(-(oppBody.z - body.z), oppBody.x - body.x);
      }
    } else {
      // Real-time tactical AI for opponent or semi-auto player
      const aiMove = this.runRealtimeAi(side, dt, stats);
      moveX = aiMove.x;
      moveZ = aiMove.z;
      body.yaw = Math.atan2(-(oppBody.z - body.z), oppBody.x - body.x);
    }

    // Integrate velocity and damping
    if (body.dodgeTimer > 0) {
      body.x += body.vx * dt;
      body.z += body.vz * dt;
      body.vx *= Math.pow(0.08, dt);
      body.vz *= Math.pow(0.08, dt);
      body.moveSpeedVisual = 1;
    } else {
      const mLen = Math.hypot(moveX, moveZ);
      const speedMult = body.isBlocking ? 0.52 : (body.windupTimer > 0 ? 0.35 : 1.0);
      if (mLen > 0.05) {
        const targetVx = (moveX / mLen) * maxSpeed * speedMult;
        const targetVz = (moveZ / mLen) * maxSpeed * speedMult;
        body.vx += (targetVx - body.vx) * Math.min(1, dt * 11);
        body.vz += (targetVz - body.vz) * Math.min(1, dt * 11);
      } else {
        body.vx *= Math.pow(0.002, dt);
        body.vz *= Math.pow(0.002, dt);
      }
      body.x += body.vx * dt;
      body.z += body.vz * dt;
      body.moveSpeedVisual = Math.min(1, Math.hypot(body.vx, body.vz) / maxSpeed);
    }
  }

  runRealtimeAi(side, dt, stats) {
    const actor = this.getActor(side);
    const body = this.fighters[side];
    const oppSide = side === 'player' ? 'enemy' : 'player';
    const oppBody = this.fighters[oppSide];
    const stance = side === 'player' ? actor.combatStance : 'balanced';

    const dx = oppBody.x - body.x;
    const dz = oppBody.z - body.z;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist;
    const nz = dz / dist;
    const reach = stats.weaponRange === 3 ? 3.2 : 2.3;

    body.aiThinkTimer -= dt;
    if (body.aiThinkTimer <= 0) {
      body.aiThinkTimer = 0.25 + Math.random() * 0.35;
      if (Math.random() < 0.35) body.aiStrafeDir *= -1;

      // React to incoming heavy windups with a dodge or shield block
      if (oppBody.pendingAttack === 'heavy' && dist < reach + 1.2) {
        if (Math.random() < 0.5 && actor.stamina >= 18) {
          this.triggerDodge(side, -nz * body.aiStrafeDir, nx * body.aiStrafeDir);
        } else {
          body.isBlocking = true;
        }
      } else {
        body.isBlocking = stance === 'defensive' && dist < reach + 0.8 && Math.random() < 0.45;
      }

      // Trigger attacks or showman taunts based on distance and stance
      if (dist <= reach + 0.25 && body.attackCd <= 0 && !body.isBlocking) {
        if (stance === 'showman' && body.tauntCd <= 0 && Math.random() < 0.35) {
          this.triggerTaunt(side);
        } else if (actor.stamina >= 24 && Math.random() < (stance === 'aggressive' ? 0.5 : 0.28)) {
          this.triggerAttack(side, 'heavy');
        } else if (actor.stamina >= 12) {
          this.triggerAttack(side, 'quick');
        }
      } else if (dist > reach + 1.5 && body.tauntCd <= 0 && Math.random() < (stance === 'showman' ? 0.3 : 0.08)) {
        this.triggerTaunt(side);
      }
    }

    // Approach, back off when low on stamina, and circle-strafe
    let mx = 0;
    let mz = 0;
    if (actor.stamina < 12 && dist < 4.5) {
      mx = -nx * 0.8 + (-nz * body.aiStrafeDir) * 0.5;
      mz = -nz * 0.8 + (nx * body.aiStrafeDir) * 0.5;
    } else if (dist > reach * 0.88) {
      mx = nx * 0.85 + (-nz * body.aiStrafeDir) * 0.45;
      mz = nz * 0.85 + (nx * body.aiStrafeDir) * 0.45;
    } else if (dist < 1.55) {
      mx = -nx * 0.5 + (-nz * body.aiStrafeDir) * 0.85;
      mz = -nz * 0.5 + (nx * body.aiStrafeDir) * 0.85;
    } else {
      mx = -nz * body.aiStrafeDir * 0.7;
      mz = nx * body.aiStrafeDir * 0.7;
    }

    return { x: mx, z: mz };
  }
}
