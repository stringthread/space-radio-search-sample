import { Axis } from "@babylonjs/core/Maths/math.axis";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";

export function createReceptionDirection() {
  const rotation = Matrix.Identity();
  const view = Matrix.Identity();
  const target = Vector3.Zero();
  const forward = Vector3.Zero();
  return (yaw: number, pitch: number) => {
    // Match the camera's view transform, including its rounding at signal boundaries.
    Matrix.RotationYawPitchRollToRef(yaw, -pitch, 0, rotation);
    Vector3.TransformCoordinatesToRef(Axis.Z, rotation, target);
    Matrix.LookAtLHToRef(Vector3.ZeroReadOnly, target, Vector3.UpReadOnly, view);
    view.invert();
    Vector3.TransformNormalToRef(Axis.Z, view, forward);
    return forward;
  };
}
