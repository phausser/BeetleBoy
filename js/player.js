const STEERING_TURN_RATE = 8.5;
const STEERING_RETURN_RATE = 11;
const STEERING_ACCELERATION = 8.8;
const LATERAL_GRIP = 6.8;
const LATERAL_ROLLING_DRAG = 1.6;
const PLAYER_MAX_SPEED = 2.75;
const PLAYER_LIMIT = 1.18;
const CURVE_FORCE = 0.62;
const OFFROAD_STEERING_FACTOR = 0.44;
const OFFROAD_GRIP_BONUS = 3.6;
const LOW_SPEED_STEERING_FACTOR = 0.42;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function moveToward(value, target, maxDelta) {
  if (value < target) {
    return Math.min(value + maxDelta, target);
  }

  if (value > target) {
    return Math.max(value - maxDelta, target);
  }

  return value;
}

export function createPlayer() {
  return {
    x: 0,
    speedX: 0,
    steering: 0,
    isOffroad: false,
    width: 102,
    height: 79,
    collisionRadius: 0.13,
  };
}

export function resetPlayer(player) {
  player.x = 0;
  player.speedX = 0;
  player.steering = 0;
  player.isOffroad = false;
}

export function updatePlayer(
  player,
  input,
  deltaTime,
  roadCurve,
  forwardSpeed,
  baseSpeed,
) {
  const direction = Number(input.right) - Number(input.left);
  const speedRatio = clamp(forwardSpeed / baseSpeed, 0.35, 1.7);
  const steeringRate =
    direction === 0 ? STEERING_RETURN_RATE : STEERING_TURN_RATE;
  const steeringTarget = direction;

  player.steering = moveToward(
    player.steering,
    steeringTarget,
    steeringRate * deltaTime,
  );

  const steeringAuthority =
    LOW_SPEED_STEERING_FACTOR + speedRatio * (1 - LOW_SPEED_STEERING_FACTOR);
  const offroadSteeringFactor = player.isOffroad ? OFFROAD_STEERING_FACTOR : 1;
  const steeringAcceleration =
    player.steering *
    STEERING_ACCELERATION *
    steeringAuthority *
    offroadSteeringFactor;
  const curveAcceleration = -roadCurve * CURVE_FORCE * speedRatio * speedRatio;
  const grip = LATERAL_GRIP + (player.isOffroad ? OFFROAD_GRIP_BONUS : 0);
  const rollingDrag = LATERAL_ROLLING_DRAG * speedRatio;

  player.speedX = moveToward(player.speedX, 0, rollingDrag * deltaTime);
  player.speedX *= Math.max(0, 1 - grip * deltaTime);
  player.speedX += (steeringAcceleration + curveAcceleration) * deltaTime;
  player.speedX = clamp(player.speedX, -PLAYER_MAX_SPEED, PLAYER_MAX_SPEED);
  player.x = clamp(
    player.x + player.speedX * deltaTime,
    -PLAYER_LIMIT,
    PLAYER_LIMIT,
  );
  player.isOffroad = Math.abs(player.x) > 1;
}
