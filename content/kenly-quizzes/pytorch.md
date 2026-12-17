<!-- Kenly seed quiz: PyTorch. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] torch-b01
Which call clears accumulated gradients before a new backward pass?
- [x] optimizer.zero_grad()
- [ ] loss.clear()
- [ ] model.reset()
- [ ] torch.no_grad()
> Explanation: gradients accumulate across backward calls, so they are cleared each step.
> Topics: pytorch, training

## [Beginner] torch-b02
What does setting `requires_grad=True` on a tensor do?
- [x] Autograd records operations on it so gradients with respect to it can be computed
- [ ] It moves the tensor to the GPU automatically
- [ ] It freezes the tensor so an optimizer cannot change it
- [ ] It converts the tensor to float16 to save memory
> Explanation: autograd tracks operations on tensors that require gradients and populates their `.grad` on backward.
> Topics: pytorch, autograd

## [Beginner] torch-b03
In a subclass of `nn.Module`, which method should you override to define the computation performed on inputs?
- [x] forward
- [ ] __call__
- [ ] backward
- [ ] compute
> Explanation: you implement `forward` and call the module itself, which runs `__call__` and then `forward` along with any hooks.
> Topics: pytorch, nn-module

## [Beginner] torch-b04
Which call moves a model's parameters and buffers to a CUDA GPU?
- [x] model.to("cuda")
- [ ] model.device("cuda")
- [ ] torch.gpu(model)
- [ ] model.cuda_enable()
> Explanation: `Module.to(device)` moves all parameters and buffers to the given device.
> Topics: pytorch, devices

## [Beginner] torch-b05
Which loss is the standard choice for multi-class classification when the model outputs raw logits?
- [x] nn.CrossEntropyLoss
- [ ] nn.MSELoss
- [ ] nn.L1Loss
- [ ] nn.BCELoss
> Explanation: `nn.CrossEntropyLoss` combines log-softmax and negative log-likelihood and expects unnormalized logits.
> Topics: pytorch, loss-functions, deep-learning

## [Beginner] torch-b06
What does `torch.utils.data.DataLoader` mainly provide on top of a Dataset?
- [x] Batching, optional shuffling and optional parallel loading of samples
- [ ] Automatic data augmentation and normalization
- [ ] Automatic train/test splitting of the dataset
- [ ] Caching the entire dataset on the GPU
> Explanation: a DataLoader wraps a Dataset and yields batches, with options such as `shuffle` and `num_workers`.
> Topics: pytorch, data-loading

## [Beginner] torch-b07
Which two methods must a custom map-style `Dataset` implement?
- [x] `__len__` and `__getitem__`
- [ ] `__iter__` and `__next__`
- [ ] `load` and `transform`
- [ ] `forward` and `backward`
> Explanation: a map-style dataset returns its size from `__len__` and a sample for an index from `__getitem__`.
> Topics: pytorch, data-loading

## [Beginner] torch-b08
What does calling `model.eval()` change?
- [x] It switches layers such as dropout and batch norm to their inference behavior
- [ ] It disables gradient computation for all tensors
- [ ] It evaluates the model on the validation set and returns accuracy
- [ ] It freezes all parameters by setting `requires_grad=False`
> Explanation: `eval()` only sets the module's training flag to False, which changes the behavior of mode-dependent layers.
> Topics: pytorch, training

## [Beginner] torch-b09
What is the main purpose of wrapping inference code in `with torch.no_grad():`?
- [x] To stop autograd from recording operations, saving memory and computation
- [ ] To put dropout and batch norm layers into evaluation mode
- [ ] To reset all gradients to zero
- [ ] To prevent the model from being moved to another device
> Explanation: inside `no_grad` no computation graph is built, which is useful when gradients are not needed.
> Topics: pytorch, autograd

## [Beginner] torch-b10
Which pattern most clearly indicates overfitting?
- [x] Training loss keeps decreasing while validation loss starts increasing
- [ ] Training and validation loss both stay high
- [ ] Training and validation loss decrease together
- [ ] Validation loss is slightly lower than training loss throughout
> Explanation: overfitting means the model fits training data well but generalizes worse to unseen data.
> Topics: pytorch, overfitting, deep-learning

## [Beginner] torch-b11
What does `loss.backward()` do?
- [x] Computes gradients of the loss with respect to tensors that require gradients and accumulates them in `.grad`
- [ ] Updates the model parameters using the learning rate
- [ ] Reverses the last optimizer step
- [ ] Runs the model's forward pass in reverse order to reconstruct inputs
> Explanation: backward performs backpropagation through the recorded graph and adds results to each leaf tensor's `.grad`.
> Topics: pytorch, autograd

## [Beginner] torch-b12
What does `optimizer.step()` do in a training loop?
- [x] Updates the parameters using their current gradients
- [ ] Computes the gradients of the loss
- [ ] Advances the DataLoader to the next batch
- [ ] Lowers the learning rate by a fixed factor
> Explanation: the optimizer applies its update rule to each parameter based on the gradients stored in `.grad`.
> Topics: pytorch, optimizers, training

## [Expert] torch-e01
An input of shape `(8, 3, 32, 32)` passes through `nn.Conv2d(3, 16, kernel_size=3, padding=1)` with default stride. What is the output shape?
- [x] (8, 16, 32, 32)
- [ ] (8, 16, 30, 30)
- [ ] (8, 3, 32, 32)
- [ ] (16, 8, 32, 32)
> Explanation: with kernel 3, padding 1 and stride 1 the spatial size is preserved and the channel count becomes 16.
> Topics: pytorch, cnn, deep-learning

## [Expert] torch-e02
What is the generally recommended way to save a trained model's weights for later loading?
- [x] `torch.save(model.state_dict(), path)`
- [ ] `torch.save(model.parameters(), path)`
- [ ] `pickle.dump(model.forward, f)`
- [ ] `model.export(path)`
> Explanation: saving the state_dict stores only tensors keyed by name, which is more portable than pickling the whole module.
> Topics: pytorch, checkpoints

## [Expert] torch-e03
In training mode, what does `nn.Dropout(p=0.5)` do to its input?
- [x] Zeroes each element with probability 0.5 and scales the remaining elements by 2
- [ ] Zeroes each element with probability 0.5 and leaves the others unchanged
- [ ] Removes half of the neurons permanently from the layer
- [ ] Multiplies all elements by 0.5
> Explanation: PyTorch uses inverted dropout, scaling surviving activations by 1/(1-p) so no rescaling is needed at inference.
> Topics: pytorch, dropout, deep-learning

## [Expert] torch-e04
Which statistics does `nn.BatchNorm2d` use to normalize inputs in eval mode?
- [x] The running mean and variance accumulated during training
- [ ] The mean and variance of the current batch
- [ ] A fixed mean of 0 and variance of 1
- [ ] The mean and variance of the first training batch
> Explanation: in eval mode batch norm uses its running estimates so outputs do not depend on the batch composition.
> Topics: pytorch, batch-norm, deep-learning

## [Expert] torch-e05
Where in a training step should `torch.nn.utils.clip_grad_norm_` be called?
- [x] After `loss.backward()` and before `optimizer.step()`
- [ ] Before `loss.backward()`
- [ ] After `optimizer.step()`
- [ ] Before `optimizer.zero_grad()` at the start of the step
> Explanation: clipping modifies the gradients, so it must happen once they are computed and before they are applied.
> Topics: pytorch, gradient-clipping, training

## [Expert] torch-e06
Why should you not apply softmax to the model output before passing it to `nn.CrossEntropyLoss`?
- [x] The loss already applies log-softmax internally, so an extra softmax distorts the loss and weakens gradients
- [ ] Softmax outputs cannot be backpropagated through
- [ ] `nn.CrossEntropyLoss` only accepts negative values
- [ ] Softmax changes the tensor shape so the loss raises an error
> Explanation: `nn.CrossEntropyLoss` expects unnormalized logits and computes log-softmax itself in a numerically stable way.
> Topics: pytorch, loss-functions

## [Expert] torch-e07
What does `torch.optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.1)` do?
- [x] Multiplies the learning rate by 0.1 every 10 calls to `scheduler.step()`
- [ ] Increases the learning rate by 0.1 every 10 epochs
- [ ] Sets the learning rate to 0.1 after 10 steps and keeps it constant
- [ ] Decays the learning rate linearly to 0 over 10 steps
> Explanation: StepLR decays the learning rate by `gamma` once every `step_size` scheduler steps.
> Topics: pytorch, lr-schedules

## [Expert] torch-e08
For an epoch-based learning rate scheduler, where should `scheduler.step()` normally be called?
- [x] After `optimizer.step()`, once per epoch
- [ ] Before the first `optimizer.step()` of each epoch
- [ ] Before every `loss.backward()` call
- [ ] Only once, before training begins
> Explanation: since PyTorch 1.1 the scheduler should step after the optimizer, otherwise the first learning rate value is skipped and a warning is raised.
> Topics: pytorch, lr-schedules, training

## [Expert] torch-e09
In float16 mixed precision training, what is the role of `torch.amp.GradScaler`?
- [x] It scales the loss up before backward so small gradients do not underflow to zero in float16
- [ ] It casts the model weights to float16 permanently
- [ ] It chooses which operations run in float16
- [ ] It normalizes gradients to unit norm
> Explanation: the scaler multiplies the loss, then unscales gradients before the step and skips steps with inf or NaN gradients.
> Topics: pytorch, mixed-precision

## [Expert] torch-e10
How many trainable parameters does `nn.Linear(128, 10)` have with default settings?
- [x] 1290
- [ ] 1280
- [ ] 138
- [ ] 1300
> Explanation: it has a 10 by 128 weight matrix (1280 values) plus a bias of 10 values.
> Topics: pytorch, nn-module

## [Expert] torch-e11
A very deep network with sigmoid activations trains extremely slowly in its early layers. Which change most directly addresses this vanishing gradient problem?
- [x] Use ReLU-family activations and residual connections
- [ ] Increase the batch size
- [ ] Add more sigmoid layers
- [ ] Remove the bias terms from all layers
> Explanation: sigmoid derivatives are at most 0.25 and shrink gradients multiplicatively, while ReLU and skip connections preserve gradient flow.
> Topics: pytorch, vanishing-gradients, deep-learning

## [Expert] torch-e12
In scaled dot-product attention, what are the query-key dot products divided by before the softmax?
- [x] The square root of the key dimension
- [ ] The sequence length
- [ ] The number of attention heads
- [ ] The batch size
> Explanation: dividing by sqrt(d_k) keeps the logits from growing with dimension and saturating the softmax.
> Topics: pytorch, attention, deep-learning

## [Expert] torch-e13
What does setting `num_workers=4` on a DataLoader do?
- [x] Loads batches in 4 worker subprocesses in parallel with the main training process
- [ ] Splits each batch across 4 GPUs
- [ ] Repeats each epoch 4 times
- [ ] Uses 4 threads for the model's forward pass
> Explanation: worker processes prepare batches in the background so data loading does not block training.
> Topics: pytorch, data-loading

## [Expert] torch-e14
What does `tensor.detach()` return?
- [x] A tensor sharing the same data but excluded from the autograd graph
- [ ] A deep copy of the tensor on the CPU
- [ ] The tensor's gradient
- [ ] A tensor with `requires_grad=True` that starts a new graph
> Explanation: detach creates a view of the same storage that does not track gradient history.
> Topics: pytorch, autograd

## [Expert] torch-e15
What does `torch.compile(model)` do?
- [x] Returns an optimized module that captures the model's graph and compiles it into faster kernels, with the first calls being slower due to compilation
- [ ] Converts the model to TorchScript and saves it to disk
- [ ] Quantizes the model weights to int8
- [ ] Checks the model's code for type errors without running it
> Explanation: torch.compile uses TorchDynamo for graph capture and a backend such as Inductor to generate optimized code, compiling lazily on first use.
> Topics: pytorch, torch-compile

## [Master] torch-m01
A training loop calls `loss.backward()` and `optimizer.step()` every iteration but never calls `optimizer.zero_grad()`. What happens?
- [x] Gradients from all previous iterations keep summing in `.grad`, so updates use increasingly wrong accumulated gradients
- [ ] PyTorch raises an error on the second backward call
- [ ] Gradients are overwritten each iteration, so training is unaffected
- [ ] The optimizer automatically zeroes gradients after each step
> Explanation: backward adds into existing `.grad` tensors, so without clearing them each update reflects the sum of past gradients.
> Topics: pytorch, training, debugging

## [Master] torch-m02
You want to emulate a batch of 128 using 4 micro-batches of 32 with a mean-reduced loss. Which procedure matches the full-batch gradient?
- [x] Call `(loss / 4).backward()` for each micro-batch, then call `optimizer.step()` and `optimizer.zero_grad()` once every 4 micro-batches
- [ ] Call `loss.backward()` and `optimizer.step()` for each micro-batch with the learning rate divided by 4
- [ ] Call `optimizer.zero_grad()` before every micro-batch and `optimizer.step()` every 4 micro-batches
- [ ] Multiply the loss by 4 before each backward call
> Explanation: gradients accumulate across backward calls, so dividing each mean loss by the number of micro-batches gives the average over 128 samples.
> Topics: pytorch, training, gradient-accumulation

## [Master] torch-m03
Backward fails with "one of the variables needed for gradient computation has been modified by an inplace operation". What is the most likely cause?
- [x] A tensor saved by autograd for the backward pass was changed in place, for example with `x += 1` or an in-place activation
- [ ] The model is on a different device than the loss
- [ ] `optimizer.zero_grad()` was called before `loss.backward()`
- [ ] The tensor has `requires_grad=False`
> Explanation: autograd tracks a version counter on saved tensors and refuses to backpropagate if they were modified after being saved.
> Topics: pytorch, autograd, debugging

## [Master] torch-m04
A model with `nn.BatchNorm1d` works in eval mode, but a training step with a batch of size 1 fails with "Expected more than 1 value per channel when training". Why?
- [x] In training mode batch norm computes per-channel batch statistics, and a single value per channel gives no usable variance
- [ ] Batch norm layers cannot be used with Linear layers
- [ ] The running mean has not been initialized yet
- [ ] The optimizer does not support batch sizes smaller than 2
> Explanation: training-mode batch norm needs more than one value per channel to estimate batch variance, which is why `drop_last=True` or larger batches are used.
> Topics: pytorch, batch-norm, debugging

## [Master] torch-m05
A validation loop uses `torch.no_grad()` but forgets `model.eval()`, and the model has dropout and batch norm. What is the consequence?
- [x] Dropout stays active and batch norm uses batch statistics and keeps updating its running statistics, so metrics are noisy and the model's state changes
- [ ] Nothing, because `no_grad` also switches layers into eval mode
- [ ] PyTorch raises an error because dropout cannot run without gradients
- [ ] Only memory usage increases, results are identical
> Explanation: `no_grad` disables autograd only, while the training flag set by `eval()` controls dropout and batch norm behavior, and running stats are buffers updated regardless of autograd.
> Topics: pytorch, training, debugging

## [Master] torch-m06
Loading a state_dict saved from a model wrapped in `nn.DataParallel` into a plain model fails with missing and unexpected keys. What is the cause?
- [x] The saved keys are prefixed with `module.`, so they must be stripped or the wrapped `model.module.state_dict()` saved instead
- [ ] DataParallel saves weights in float16
- [ ] state_dicts cannot be loaded on a different number of GPUs
- [ ] The optimizer state was saved instead of the model state
> Explanation: the wrapper stores the original model as the attribute `module`, which prefixes every parameter name.
> Topics: pytorch, checkpoints, debugging

## [Master] torch-m07
To resume training with Adam exactly where it stopped, what should a checkpoint contain besides the model's state_dict?
- [x] The optimizer's state_dict, the scheduler's state_dict and the epoch or step counter
- [ ] Nothing else, because Adam is stateless
- [ ] Only the current learning rate
- [ ] The full DataLoader object
> Explanation: Adam keeps per-parameter moment estimates and the scheduler tracks progress, so omitting them changes the training trajectory after resuming.
> Topics: pytorch, checkpoints, optimizers

## [Master] torch-m08
Given `x = torch.ones(3, requires_grad=True)`, `y = x * 2`, `z = y.sum()`, and `z.backward()`, what is `y.grad`?
- [x] None, because `y` is a non-leaf tensor and its gradient is not retained unless `y.retain_grad()` is called
- [ ] A tensor of ones
- [ ] A tensor of twos
- [ ] It raises an error because `y` does not require gradients
> Explanation: by default autograd only populates `.grad` for leaf tensors, and PyTorch warns when accessing `.grad` of a non-leaf.
> Topics: pytorch, autograd

## [Master] torch-m09
Calling `loss.backward()` twice on the same graph raises "Trying to backward through the graph a second time". Why?
- [x] Intermediate buffers are freed after the first backward unless `retain_graph=True` is passed
- [ ] Gradients were not zeroed between the calls
- [ ] The loss tensor was moved to the CPU
- [ ] backward can only be called inside `torch.no_grad()`
> Explanation: to save memory autograd releases saved tensors after backward, so a second pass needs `retain_graph=True` on the first call.
> Topics: pytorch, autograd, debugging

## [Master] torch-m10
In the context of `torch.compile`, what is a graph break?
- [x] TorchDynamo stops capturing at unsupported code such as some data-dependent Python logic, runs that part eagerly, and compiles the surrounding pieces as separate graphs
- [ ] A runtime error that forces the whole model back to TorchScript
- [ ] The point where gradients are detached between two layers
- [ ] A crash caused by mismatched tensor devices
> Explanation: graph breaks keep the program correct but reduce optimization opportunities, so minimizing them improves compiled performance.
> Topics: pytorch, torch-compile

## [Master] torch-m11
Why is loss scaling usually unnecessary when training with bfloat16 autocast but important with float16?
- [x] bfloat16 has the same exponent range as float32, so small gradients rarely underflow, while float16 has a much narrower range
- [ ] bfloat16 has more mantissa bits than float16
- [ ] bfloat16 operations always run in float32 on the GPU
- [ ] float16 does not support backpropagation
> Explanation: bfloat16 trades mantissa precision for an 8-bit exponent, matching float32's dynamic range.
> Topics: pytorch, mixed-precision

## [Master] torch-m12
What is the purpose of a causal mask in a transformer decoder's self-attention?
- [x] It prevents each position from attending to later positions, so predictions depend only on past tokens
- [ ] It hides padding tokens from the loss function
- [ ] It randomly drops attention weights for regularization
- [ ] It restricts attention to a fixed-size local window
> Explanation: setting future-position scores to negative infinity before softmax enforces autoregressive generation.
> Topics: pytorch, transformers, deep-learning

## [Master] torch-m13
Why do transformers need positional encodings or embeddings?
- [x] Self-attention is permutation-equivariant, so without position information the model cannot tell token order
- [ ] They normalize the token embeddings to unit length
- [ ] They reduce the quadratic cost of attention
- [ ] They replace the need for a vocabulary embedding
> Explanation: attention treats inputs as a set, so order must be injected explicitly through positional information.
> Topics: pytorch, transformers, deep-learning

## [Master] torch-m14
When using float16 autocast with `GradScaler` and gradient norm clipping, what must you call before `clip_grad_norm_`?
- [x] `scaler.unscale_(optimizer)`
- [ ] `scaler.update()`
- [ ] `optimizer.zero_grad()`
- [ ] `torch.cuda.synchronize()`
> Explanation: gradients are still multiplied by the scale factor after backward, so they must be unscaled for the clipping threshold to be meaningful.
> Topics: pytorch, mixed-precision, gradient-clipping

## [Master] torch-m15
How does `torch.optim.AdamW` differ from `torch.optim.Adam` with a `weight_decay` argument?
- [x] AdamW applies weight decay directly to the weights, decoupled from the adaptive gradient update, while Adam adds an L2 term to the gradient
- [ ] AdamW does not use momentum
- [ ] Adam ignores the `weight_decay` argument entirely
- [ ] AdamW uses a fixed learning rate schedule internally
> Explanation: in Adam the L2 term gets rescaled by the adaptive denominators, whereas AdamW decays weights uniformly, which usually regularizes better.
> Topics: pytorch, optimizers, regularization

## [Master] torch-m16
After `y = x.transpose(0, 1)`, calling `y.view(-1)` raises an error. What is the correct explanation?
- [x] The transposed tensor is not contiguous, and `view` requires a compatible memory layout, so use `reshape` or call `.contiguous()` first
- [ ] `view` cannot accept -1 as a dimension
- [ ] transpose copies the data to a different device
- [ ] `view` only works on tensors with `requires_grad=False`
> Explanation: `view` never copies data, so it fails when strides are incompatible, while `reshape` copies when necessary.
> Topics: pytorch, tensors, debugging

## [Master] torch-m17
A regression model outputs shape `(N, 1)` and the targets have shape `(N,)`, and `nn.MSELoss` is used. What goes wrong?
- [x] The tensors broadcast to `(N, N)`, so the loss compares every prediction with every target and training silently learns the wrong thing apart from a warning
- [ ] PyTorch raises a shape mismatch error immediately
- [ ] The loss is computed correctly because MSELoss squeezes inputs automatically
- [ ] Only the first sample contributes to the loss
> Explanation: broadcasting `(N, 1)` against `(N,)` produces an `(N, N)` difference, so targets should be reshaped to match predictions.
> Topics: pytorch, loss-functions, debugging

## [Master] torch-m18
When fine-tuning, you set `requires_grad=False` on all backbone parameters but still pass `model.parameters()` to AdamW with weight decay. What happens to the backbone weights?
- [x] They stay unchanged, because the optimizer skips parameters whose `.grad` is None
- [ ] They shrink toward zero because weight decay still applies
- [ ] AdamW raises an error for parameters without gradients
- [ ] They are updated with the head's gradients
> Explanation: frozen parameters never receive gradients, and PyTorch optimizers skip parameters with no gradient, including their weight decay.
> Topics: pytorch, fine-tuning, optimizers
