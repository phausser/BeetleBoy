const STEERING_TURN_RATE = 10.2;
const STEERING_RETURN_RATE = 12.2;
const STEERING_ACCELERATION = 8.9;
const LATERAL_GRIP = 5.85;
const LATERAL_ROLLING_DRAG = 0.18;
const PLAYER_MAX_SPEED = 2.55;
const PLAYER_LIMIT = 1.18;
const CURVE_FORCE = 0.98;
const OFFROAD_STEERING_FACTOR = 0.44;
const OFFROAD_GRIP_BONUS = 3.6;
const LOW_SPEED_STEERING_FACTOR = 0.5;
const CURVE_STEERING_PENALTY = 0.31;
const MIN_CURVE_STEERING_AUTHORITY = 0.56;
const WHEEL_ROTATION_FACTOR = 0.010;
const FULL_ROTATION = Math.PI * 2;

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
    wheelRotation: 0,
    isOffroad: false,
    width: 100,
    height: 116,
    collisionRadius: 0.13,
  };
}

export function resetPlayer(player) {
  player.x = 0;
  player.speedX = 0;
  player.steering = 0;
  player.wheelRotation = 0;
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
  const curveDifficulty = clamp(
    Math.abs(roadCurve) * speedRatio * speedRatio * CURVE_STEERING_PENALTY,
    0,
    1 - MIN_CURVE_STEERING_AUTHORITY,
  );
  const offroadSteeringFactor = player.isOffroad ? OFFROAD_STEERING_FACTOR : 1;
  const steeringAcceleration =
    player.steering *
    STEERING_ACCELERATION *
    steeringAuthority *
    (1 - curveDifficulty) *
    offroadSteeringFactor;
  const curveAcceleration = -roadCurve * CURVE_FORCE * speedRatio * speedRatio;
  const dynamicGrip = LATERAL_GRIP + (0.24 - speedRatio * 0.34);
  const grip = Math.max(4.2, dynamicGrip) + (player.isOffroad ? OFFROAD_GRIP_BONUS : 0);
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
  player.wheelRotation =
    (player.wheelRotation + forwardSpeed * deltaTime * WHEEL_ROTATION_FACTOR) %
    FULL_ROTATION;
  player.isOffroad = Math.abs(player.x) > 1;
}
